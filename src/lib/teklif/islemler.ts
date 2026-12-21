"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { kisitIletisi } from "@/lib/etiketler";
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
import { teklifEngeli } from "./kurallar";
import {
  kabulSemasi,
  retSemasi,
  teklifDuzenlemeSemasi,
  teklifSemasi,
  yeniTeklifSemasi,
} from "./sema";

const OTURUMSUZ: Sonuc<never> = { tamam: false, hata: OTURUM_YOK };
const VERILEMEZ: Sonuc<never> = {
  tamam: false,
  hata: "Bu ilana teklif veremezsiniz. Üretim talebine üretici, toptan alıma toptancı teklif verir.",
};
const ILAN_KAPALI: Sonuc<never> = {
  tamam: false,
  hata: "Bu ilan artık teklif almıyor. Kapanmış ya da kaldırılmış olabilir.",
};
const DEGISTIRILEMEZ: Sonuc<never> = {
  tamam: false,
  hata: "Bu teklif artık değiştirilemez. Hakkında karar verilmiş ya da geri çekilmiş.",
};
const KARAR_YETKISIZ: Sonuc<never> = {
  tamam: false,
  hata: "Bu teklif hakkında karar veremezsiniz. Kararı yalnızca talebin sahibi verir.",
};

/** `teklif_kabul` ve `teklif_reddet` işlevlerinin hata kodları. */
const KARAR_ILETILERI: Record<string, string> = {
  TK001: "Bu teklif hakkında karar verilmiş ya da teklif geri çekilmiş. Sayfayı yenileyin.",
  TK002: "Teklifin süresi dolmuş; kabul edilemez. Firma tarihi uzatırsa yeniden değerlendirebilirsiniz.",
  TK003: "Firma bu arada teklifini değiştirdi. Sayfayı yenileyip yeni koşullara bakın.",
  TK004: "Bu kapsam için başka bir teklifle anlaşma yapılmış. Sayfayı yenileyin.",
  TK005: "İlan yönetici tarafından kaldırıldığı için teklif kabul edilemez.",
  TK006: "Bu firmanın hesabı askıda; teklifi şu an kabul edilemez. Başka bir teklifi seçebilirsiniz.",
};

const alan = (ad: string, ileti: string): Sonuc<never> => ({
  tamam: false,
  hata: ALAN_HATASI,
  alanHatalari: { [ad]: ileti },
});

function kayitHatasi(eylem: string, hata: { code: string; message: string }): Sonuc<never> {
  if (hata.code === "42501") return VERILEMEZ;
  const ileti = kisitIletisi(hata.message);
  return ileti ? { tamam: false, hata: ileti } : hatayiYaz(eylem, hata);
}

export async function teklifVer(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let gonderiId: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = yeniTeklifSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const { gonderi_id, kapsam, sutunlar } = girdi.data;
    gonderiId = gonderi_id;

    const supabase = await sunucuIstemcisi();
    const { data: gonderi, error: okumaHatasi } = await supabase
      .from("gonderiler")
      .select("sahip_id, tur, durum, parcalar:gonderi_parcalari(id)")
      .eq("id", gonderi_id)
      .maybeSingle();
    if (okumaHatasi) return hatayiYaz("teklif-ver", okumaHatasi);
    if (!gonderi) return ILAN_KAPALI;
    const engel = teklifEngeli(gonderi, oturum);
    if (engel) return engel === "kapali" ? ILAN_KAPALI : VERILEMEZ;
    if (kapsam !== null && !gonderi.parcalar.some(({ id }) => id === kapsam)) {
      return alan("kapsam", "Bu parça ilandan çıkarılmış. Sayfayı yenileyip yeniden seçin.");
    }
    const bekle = await hizSiniri("teklif", oturum.kullaniciId);
    if (bekle) return bekle;

    // Kullanıcının kendi oturumuyla yazılır; veritabanı kuralı yeniden denetler.
    const { error } = await supabase
      .from("teklifler")
      .insert({ ...sutunlar, gonderi_id, parca_id: kapsam, veren_id: oturum.kullaniciId });
    if (error?.code === "23505") {
      return alan(
        "kapsam",
        "Bunun için bekleyen bir teklifiniz var. Tekliflerim sayfasından düzenleyebilirsiniz.",
      );
    }
    if (error) return kayitHatasi("teklif-ver", error);
  } catch (hata) {
    return hatayiYaz("teklif-ver", hata);
  }
  revalidatePath(`/gonderi/${gonderiId}`, "layout");
  revalidatePath("/tekliflerim");
  redirect("/tekliflerim?sonuc=verildi");
}

export async function teklifDuzenle(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = teklifDuzenlemeSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const bekle = await hizSiniri("teklif", oturum.kullaniciId);
    if (bekle) return bekle;

    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .from("teklifler")
      .update(girdi.data.sutunlar)
      .eq("id", girdi.data.teklif_id)
      .eq("veren_id", oturum.kullaniciId)
      .eq("durum", "beklemede")
      .select("gonderi_id");
    if (error) return kayitHatasi("teklif-duzenle", error);
    if (data.length === 0) return DEGISTIRILEMEZ;
    revalidatePath(`/gonderi/${data[0].gonderi_id}`, "layout");
  } catch (hata) {
    return hatayiYaz("teklif-duzenle", hata);
  }
  revalidatePath("/tekliflerim");
  redirect("/tekliflerim?sonuc=guncellendi");
}

export async function teklifGeriCek(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = teklifSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const bekle = await hizSiniri("teklif", oturum.kullaniciId);
    if (bekle) return bekle;

    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .from("teklifler")
      .update({ durum: "geri_cekildi" })
      .eq("id", girdi.data.teklif_id)
      .eq("veren_id", oturum.kullaniciId)
      .eq("durum", "beklemede")
      .select("gonderi_id");
    if (error) return kayitHatasi("teklif-geri-cek", error);
    if (data.length === 0) return DEGISTIRILEMEZ;
    revalidatePath(`/gonderi/${data[0].gonderi_id}`, "layout");
    revalidatePath("/tekliflerim");
    return { tamam: true, veri: "Teklif geri çekildi." };
  } catch (hata) {
    return hatayiYaz("teklif-geri-cek", hata);
  }
}

/**
 * Karar işlemlerinin ortak gövdesi. Yetkiyi ve teklifin durumunu, ilanı ya da
 * teklifi kilitleyen veritabanı işlevi denetler; başarılıysa null döner.
 */
async function kararVer(
  eylem: string,
  teklifId: string,
  uygula: (istemci: Awaited<ReturnType<typeof sunucuIstemcisi>>) => PromiseLike<{
    error: { code: string; message: string } | null;
  }>,
): Promise<{ gonderiId: string } | Sonuc<never>> {
  const supabase = await sunucuIstemcisi();
  const { data: teklif, error: okumaHatasi } = await supabase
    .from("teklifler")
    .select("gonderi_id")
    .eq("id", teklifId)
    .maybeSingle();
  if (okumaHatasi) return hatayiYaz(eylem, okumaHatasi);
  if (!teklif) return KARAR_YETKISIZ;

  const { error } = await uygula(supabase);
  if (error?.code === "42501") return KARAR_YETKISIZ;
  const ileti = error && KARAR_ILETILERI[error.code];
  if (ileti) return { tamam: false, hata: ileti };
  if (error) return hatayiYaz(eylem, error);

  revalidatePath("/akis");
  revalidatePath("/tekliflerim");
  revalidatePath(`/gonderi/${teklif.gonderi_id}`, "layout");
  return { gonderiId: teklif.gonderi_id };
}

export async function teklifKabulEt(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let anlasmaId: string | null = null;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = kabulSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const bekle = await hizSiniri("teklif", oturum.kullaniciId);
    if (bekle) return bekle;
    const { teklif_id, surum } = girdi.data;
    const sonuc = await kararVer("teklif-kabul", teklif_id, async (istemci) => {
      const yanit = await istemci.rpc("teklif_kabul", { p_teklif_id: teklif_id, p_surum: surum });
      anlasmaId = yanit.data;
      return yanit;
    });
    if ("tamam" in sonuc) return sonuc;
    revalidatePath("/anlasmalar");
  } catch (hata) {
    return hatayiYaz("teklif-kabul", hata);
  }
  redirect(`/anlasmalar/${anlasmaId}?sonuc=kabul`);
}

export async function teklifReddet(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let gonderiId: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = retSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const bekle = await hizSiniri("teklif", oturum.kullaniciId);
    if (bekle) return bekle;
    const { teklif_id, ret_nedeni } = girdi.data;
    const sonuc = await kararVer("teklif-ret", teklif_id, (istemci) =>
      istemci.rpc("teklif_reddet", { p_teklif_id: teklif_id, p_neden: ret_nedeni }),
    );
    if ("tamam" in sonuc) return sonuc;
    gonderiId = sonuc.gonderiId;
  } catch (hata) {
    return hatayiYaz("teklif-ret", hata);
  }
  redirect(`/gonderi/${gonderiId}/teklifler?sonuc=ret`);
}
