"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { gunYaz } from "@/lib/bicim";
import { vektorleriSonraTamamla } from "@/lib/ai/vektor";
import { kisitIletisi } from "@/lib/etiketler";
import { FIRMA_GOREMEZ, firmaGorebilir } from "@/lib/firma/kurallar";
import {
  ALAN_HATASI,
  alanHatasi,
  formVerisi,
  hatayiYaz,
  OTURUM_YOK,
  type Sonuc,
} from "@/lib/form/sonuc";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { hizSiniri } from "@/lib/yetki/hiz-siniri";
import { islemOturumu } from "@/lib/yetki/oturum";
import { gorselleriSil, gorselleriYukle } from "./gorseller";
import { acilabilirTurler } from "./kurallar";
import {
  COKLU_ALANLAR,
  GECMIS_TARIH,
  gonderiDurumuSemasi,
  gonderiDuzenlemeSemasi,
  yeniGonderiSemasi,
} from "./sema";

const OTURUMSUZ: Sonuc<never> = { tamam: false, hata: OTURUM_YOK };
const YETKISIZ: Sonuc<never> = {
  tamam: false,
  hata: "Bu ilanı düzenleyemezsiniz. İlan size ait değil ya da kaldırılmış.",
};

const alan = (ad: string, ileti: string): Sonuc<never> => ({
  tamam: false,
  hata: ALAN_HATASI,
  alanHatalari: { [ad]: ileti },
});
const GORSEL_ICERIGI = alan(
  "gorseller",
  "Görsellerden birinin içeriği JPG ya da PNG değil. Başka bir görsel seçin.",
);

/** Kayıt işlevlerinin veritabanı hatasını kullanıcı iletisine çevirir. */
function kayitHatasi(eylem: string, hata: { code: string; message: string }): Sonuc<never> {
  if (hata.code === "42501") return YETKISIZ;
  const ileti = kisitIletisi(hata.message);
  if (ileti) return { tamam: false, hata: ileti };
  if (hata.code === "23503") return alan("kategori_id", "Listeden bir kategori seçin.");
  return hatayiYaz(eylem, hata);
}

export async function ilanAc(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = yeniGonderiSemasi.safeParse(formVerisi(form, COKLU_ALANLAR));
    if (!girdi.success) return alanHatasi(girdi.error);
    const veri = girdi.data;
    if (!acilabilirTurler(oturum.roller).includes(veri.tur)) {
      return alan("tur", "Hesap türünüz bu ilanı açamaz. Talebi alıcı, stok ilanını toptancı açar.");
    }
    const bekle = await hizSiniri("ilan", oturum.kullaniciId);
    if (bekle) return bekle;

    const supabase = await sunucuIstemcisi();
    if (veri.firma_id) {
      const { data: firma, error: firmaHatasi } = await supabase
        .from("firmalar")
        .select("dogrulandi")
        .eq("id", veri.firma_id)
        .maybeSingle();
      if (firmaHatasi) return hatayiYaz("ilan-ac", firmaHatasi);
      if (firma && !firmaGorebilir(veri.gorunurluk, firma.dogrulandi)) {
        return alan("gorunurluk", FIRMA_GOREMEZ);
      }
    }

    const yollar = await gorselleriYukle(oturum.kullaniciId, veri.gorseller);
    if (!yollar) return GORSEL_ICERIGI;

    // Kullanıcının kendi oturumuyla yazılır: RLS rolü ve sahipliği yeniden denetler.
    const { data, error } = await supabase.rpc("gonderi_ac", {
      p_tur: veri.tur,
      p_baslik: veri.baslik,
      p_aciklama: veri.aciklama,
      p_kategori_id: veri.kategori_id,
      p_adet: veri.adet,
      p_sehir: veri.sehir,
      p_gorunurluk: veri.gorunurluk,
      p_son_tarih: veri.son_tarih ?? undefined,
      p_parcalar: veri.parcalar,
      p_gorseller: yollar,
    });
    if (error) {
      await gorselleriSil(yollar);
      return kayitHatasi("ilan-ac", error);
    }
    hedef = `/gonderi/${data}?sonuc=acildi`;
    vektorleriSonraTamamla();
    if (veri.firma_id) {
      // Talep yayınlandı; istek gitmezse kullanıcı aynı talep için yeniden isteyebilir.
      const { error: istekHatasi } = await supabase.rpc("teklif_iste", {
        p_gonderi_id: data,
        p_firma_id: veri.firma_id,
      });
      if (istekHatasi) hatayiYaz("teklif-iste", istekHatasi);
      hedef = istekHatasi
        ? `/firma/${veri.firma_id}/teklif-iste?sonuc=gitmedi`
        : `/gonderi/${data}?sonuc=istendi`;
    }
  } catch (hata) {
    return hatayiYaz("ilan-ac", hata);
  }
  revalidatePath("/akis");
  redirect(hedef);
}

export async function ilanDuzenle(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let gonderiId: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = gonderiDuzenlemeSemasi.safeParse(formVerisi(form, COKLU_ALANLAR));
    if (!girdi.success) return alanHatasi(girdi.error);
    const veri = girdi.data;
    gonderiId = veri.gonderi_id;

    const supabase = await sunucuIstemcisi();
    const { data: eski, error: okumaHatasi } = await supabase
      .from("gonderiler")
      .select("son_tarih")
      .eq("id", gonderiId)
      .eq("sahip_id", oturum.kullaniciId)
      .neq("durum", "kaldirildi")
      .maybeSingle();
    if (okumaHatasi) return hatayiYaz("ilan-duzenle", okumaHatasi);
    if (!eski) return YETKISIZ;
    // Eski ilanın geçmişte kalan tarihi aynen kalabilir, yeni tarih geçmişte olamaz.
    if (veri.son_tarih && veri.son_tarih !== eski.son_tarih && veri.son_tarih < gunYaz(new Date())) {
      return alan("son_tarih", GECMIS_TARIH);
    }
    const bekle = await hizSiniri("ilan_duzenle", oturum.kullaniciId);
    if (bekle) return bekle;

    const yollar = await gorselleriYukle(oturum.kullaniciId, veri.gorseller);
    if (!yollar) return GORSEL_ICERIGI;

    const { data: silinen, error } = await supabase.rpc("gonderi_duzenle", {
      p_id: gonderiId,
      p_baslik: veri.baslik,
      p_aciklama: veri.aciklama,
      p_kategori_id: veri.kategori_id,
      p_adet: veri.adet,
      p_sehir: veri.sehir,
      p_gorunurluk: veri.gorunurluk,
      p_son_tarih: veri.son_tarih ?? undefined,
      p_parcalar: veri.parcalar,
      p_kalan_gorseller: veri.kalan_gorsel,
      p_yeni_gorseller: yollar,
    });
    if (error) {
      await gorselleriSil(yollar);
      return kayitHatasi("ilan-duzenle", error);
    }
    await gorselleriSil(silinen);
    vektorleriSonraTamamla();
  } catch (hata) {
    return hatayiYaz("ilan-duzenle", hata);
  }
  revalidatePath("/akis");
  revalidatePath(`/gonderi/${gonderiId}`);
  redirect(`/gonderi/${gonderiId}?sonuc=guncellendi`);
}

/** İlanı kapatır ya da yeniden yayına alır; geri alınabildiği için onay istenmez. */
export async function ilanDurumuDegistir(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = gonderiDurumuSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const { gonderi_id, durum } = girdi.data;
    const bekle = await hizSiniri("ilan_duzenle", oturum.kullaniciId);
    if (bekle) return bekle;

    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .from("gonderiler")
      .update({ durum })
      .eq("id", gonderi_id)
      .eq("sahip_id", oturum.kullaniciId)
      .neq("durum", "kaldirildi")
      .select("id");
    if (error) return kayitHatasi("ilan-durumu", error);
    if (data.length === 0) return YETKISIZ;

    revalidatePath("/akis");
    revalidatePath(`/gonderi/${gonderi_id}`);
    return {
      tamam: true,
      veri: durum === "kapandi" ? "İlan kapatıldı." : "İlan yeniden yayında.",
    };
  } catch (hata) {
    return hatayiYaz("ilan-durumu", hata);
  }
}
