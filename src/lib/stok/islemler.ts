"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { vektorleriSonraTamamla } from "@/lib/ai/vektor";
import { kisitIletisi } from "@/lib/etiketler";
import {
  ALAN_HATASI,
  alanHatasi,
  formVerisi,
  hatayiYaz,
  OTURUM_YOK,
  type Sonuc,
} from "@/lib/form/sonuc";
import { gorselleriSil, gorselleriYukle } from "@/lib/gonderi/gorseller";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { hizSiniri } from "@/lib/yetki/hiz-siniri";
import { islemOturumu, rolVarMi } from "@/lib/yetki/oturum";
import { COKLU_ALANLAR, urunDurumuSemasi, urunDuzenlemeSemasi, yeniUrunSemasi } from "./sema";

const DEPO = "urun-gorselleri";
const OTURUMSUZ: Sonuc<never> = { tamam: false, hata: OTURUM_YOK };
const YETKISIZ: Sonuc<never> = {
  tamam: false,
  hata: "Bu ürünü düzenleyemezsiniz. Ürün size ait değil, silinmiş ya da yönetici tarafından kaldırılmış.",
};
const TOPTANCI_DEGIL: Sonuc<never> = {
  tamam: false,
  hata: "Kataloğa yalnızca toptancı hesabı ürün ekler. Profilinizden hesap türünüze ekleyebilirsiniz.",
};

const alan = (ad: string, ileti: string): Sonuc<never> => ({
  tamam: false,
  hata: ALAN_HATASI,
  alanHatalari: { [ad]: ileti },
});

function kayitHatasi(eylem: string, hata: { code: string; message: string }): Sonuc<never> {
  if (hata.code === "42501") return YETKISIZ;
  if (hata.code === "23503") return alan("kategori_id", "Listeden bir kategori seçin.");
  const ileti = kisitIletisi(hata.message);
  return ileti ? { tamam: false, hata: ileti } : hatayiYaz(eylem, hata);
}

/**
 * Yeni görseli yükler ve ürünü kademeleriyle tek işlemde yazar. Kullanıcının
 * kendi oturumuyla çalışır: RLS rolü ve sahipliği yeniden denetler.
 */
async function kaydet(
  eylem: string,
  kullaniciId: string,
  veri: z.output<typeof yeniUrunSemasi>,
  mevcut?: { id: string; gorselYolu: string | null },
): Promise<{ id: string } | Sonuc<never>> {
  const yollar = await gorselleriYukle(kullaniciId, veri.gorseller, DEPO);
  if (!yollar) {
    return alan("gorseller", "Dosyanın içeriği JPG ya da PNG değil. Başka bir görsel seçin.");
  }
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase.rpc("stok_urunu_kaydet", {
    p_id: mevcut?.id,
    p_ad: veri.ad,
    p_aciklama: veri.aciklama,
    p_kategori_id: veri.kategori_id,
    p_birim: veri.birim,
    p_stok_adedi: veri.stok_adedi,
    p_kademeler: veri.kademeler,
    p_gorsel_yolu: yollar[0] ?? mevcut?.gorselYolu ?? undefined,
  });
  if (error) {
    await gorselleriSil(yollar, DEPO);
    return kayitHatasi(eylem, error);
  }
  vektorleriSonraTamamla();
  return { id: data };
}

export async function urunEkle(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let urunId: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = yeniUrunSemasi.safeParse(formVerisi(form, COKLU_ALANLAR));
    if (!girdi.success) return alanHatasi(girdi.error);
    if (!rolVarMi(oturum, "toptanci")) return TOPTANCI_DEGIL;
    const bekle = await hizSiniri("urun", oturum.kullaniciId);
    if (bekle) return bekle;

    const sonuc = await kaydet("urun-ekle", oturum.kullaniciId, girdi.data);
    if ("tamam" in sonuc) return sonuc;
    urunId = sonuc.id;
  } catch (hata) {
    return hatayiYaz("urun-ekle", hata);
  }
  revalidatePath("/stok");
  redirect(`/stok/${urunId}?sonuc=eklendi`);
}

export async function urunDuzenle(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let urunId: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = urunDuzenlemeSemasi.safeParse(formVerisi(form, COKLU_ALANLAR));
    if (!girdi.success) return alanHatasi(girdi.error);
    const veri = girdi.data;
    urunId = veri.urun_id;

    const supabase = await sunucuIstemcisi();
    const { data: eski, error } = await supabase
      .from("stok_urunleri")
      .select("gorsel_yolu")
      .eq("id", urunId)
      .eq("sahip_id", oturum.kullaniciId)
      .maybeSingle();
    if (error) return hatayiYaz("urun-duzenle", error);
    if (!eski) return YETKISIZ;
    const bekle = await hizSiniri("urun", oturum.kullaniciId);
    if (bekle) return bekle;

    const kalan = veri.kalan_gorsel.length > 0 ? eski.gorsel_yolu : null;
    const sonuc = await kaydet("urun-duzenle", oturum.kullaniciId, veri, {
      id: urunId,
      gorselYolu: kalan,
    });
    if ("tamam" in sonuc) return sonuc;
    if (eski.gorsel_yolu && !kalan) await gorselleriSil([eski.gorsel_yolu], DEPO);
  } catch (hata) {
    return hatayiYaz("urun-duzenle", hata);
  }
  revalidatePath("/stok");
  revalidatePath(`/stok/${urunId}`);
  redirect(`/stok/${urunId}?sonuc=guncellendi`);
}

/** Ürünü katalogdan kaldırır ya da geri koyar; geri alınabildiği için onay istenmez. */
export async function urunDurumuDegistir(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = urunDurumuSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const { urun_id, aktif } = girdi.data;
    const bekle = await hizSiniri("urun", oturum.kullaniciId);
    if (bekle) return bekle;

    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .from("stok_urunleri")
      .update({ aktif })
      .eq("id", urun_id)
      .eq("sahip_id", oturum.kullaniciId)
      .select("id");
    if (error) return kayitHatasi("urun-durumu", error);
    if (data.length === 0) return YETKISIZ;

    revalidatePath("/stok");
    revalidatePath(`/stok/${urun_id}`);
    return { tamam: true, veri: aktif ? "Ürün yeniden katalogda." : "Ürün katalogdan kaldırıldı." };
  } catch (hata) {
    return hatayiYaz("urun-durumu", hata);
  }
}
