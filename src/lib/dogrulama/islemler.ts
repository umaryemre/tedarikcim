"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { kisitIletisi } from "@/lib/etiketler";
import { alanHatasi, formVerisi, hatayiYaz, OTURUM_YOK, type Sonuc } from "@/lib/form/sonuc";
import { firmaOku } from "@/lib/profil/sorgular";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { yonetimIstemcisi } from "@/lib/supabase/yonetim";
import { HIZ_SINIRI_ILETISI, hizSiniriIcinde } from "@/lib/yetki/hiz-siniri";
import { oturumOku, rolVarMi } from "@/lib/yetki/oturum";
import { dosyaTuruBul } from "./kurallar";
import { basvuruSemasi, onaySemasi, retSemasi } from "./sema";

const DEPO = "vergi-levhalari";
const OTURUMSUZ: Sonuc<never> = { tamam: false, hata: OTURUM_YOK };

export async function basvuruYap(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  try {
    const oturum = await oturumOku();
    if (!oturum) return OTURUMSUZ;
    const girdi = basvuruSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);

    if (!rolVarMi(oturum, "uretici", "toptanci")) {
      return { tamam: false, hata: "Doğrulama başvurusunu yalnızca üretici ve toptancılar yapabilir." };
    }
    const firma = await firmaOku(oturum.kullaniciId);
    if (!firma) return { tamam: false, hata: "Önce profil sayfasında firma bilgilerinizi ekleyin." };
    if (firma.dogrulandi) return { tamam: false, hata: "Firmanız zaten doğrulanmış." };
    if (!(await hizSiniriIcinde("basvuru", oturum.kullaniciId))) {
      return { tamam: false, hata: HIZ_SINIRI_ILETISI };
    }

    const { vergi_no, vergi_dairesi, levha } = girdi.data;
    const baytlar = new Uint8Array(await levha.arrayBuffer());
    const tur = dosyaTuruBul(baytlar);
    if (!tur) {
      return {
        tamam: false,
        hata: "Dosya kabul edilmedi.",
        alanHatalari: { levha: "Dosyanın içeriği PDF, JPG ya da PNG değil. Başka bir dosya seçin." },
      };
    }

    // Yol sunucuda üretilir; kullanıcının dosya adı kullanılmaz.
    const yol = `${oturum.kullaniciId}/${randomUUID()}.${tur.uzanti}`;
    const supabase = await sunucuIstemcisi();
    const yukleme = await supabase.storage
      .from(DEPO)
      .upload(yol, baytlar, { contentType: tur.mime });
    if (yukleme.error) return hatayiYaz("levha-yukle", yukleme.error);

    const { error } = await supabase.from("dogrulama_basvurulari").insert({
      firma_id: firma.id,
      basvuran_id: oturum.kullaniciId,
      vergi_no,
      vergi_dairesi,
      levha_yolu: yol,
    });
    if (error) {
      // Sahipsiz kalan dosya silinir. Kullanıcının silme yetkisi olmadığı için sunucu yoluyla.
      const silme = await yonetimIstemcisi().storage.from(DEPO).remove([yol]);
      if (silme.error) hatayiYaz("levha-temizle", silme.error);
      const ileti = kisitIletisi(error.message);
      return ileti ? { tamam: false, hata: ileti } : hatayiYaz("basvuru", error);
    }
  } catch (hata) {
    return hatayiYaz("basvuru", hata);
  }
  revalidatePath("/", "layout");
  return { tamam: true, veri: "Başvurunuz alındı." };
}

type Karar = { durum: "onaylandi" } | { durum: "reddedildi"; ret_gerekcesi: string };

/**
 * Kararı yöneticinin kendi oturumuyla yazar: RLS yetkiyi ikinci kez denetler,
 * tetikleyici inceleyeni, rozeti ve işlem kaydını yazar.
 */
async function kararVer(basvuruId: string, karar: Karar): Promise<Sonuc> {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("dogrulama_basvurulari")
    .update(karar)
    .eq("id", basvuruId)
    .eq("durum", "beklemede")
    .select("id");
  if (error) return hatayiYaz("basvuru-karar", error);
  if (data.length === 0) {
    return { tamam: false, hata: "Bu başvuru daha önce karara bağlanmış. Sayfayı yenileyin." };
  }
  revalidatePath("/", "layout");
  return { tamam: true, veri: "Karar kaydedildi." };
}

const YETKISIZ: Sonuc<never> = { tamam: false, hata: "Bu işlemi yalnızca yönetici yapabilir." };

export async function basvuruyuOnayla(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  try {
    const oturum = await oturumOku();
    if (!oturum) return OTURUMSUZ;
    const girdi = onaySemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    if (!rolVarMi(oturum, "yonetici")) return YETKISIZ;
    return await kararVer(girdi.data.basvuru_id, { durum: "onaylandi" });
  } catch (hata) {
    return hatayiYaz("basvuru-onay", hata);
  }
}

export async function basvuruyuReddet(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  try {
    const oturum = await oturumOku();
    if (!oturum) return OTURUMSUZ;
    const girdi = retSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    if (!rolVarMi(oturum, "yonetici")) return YETKISIZ;
    return await kararVer(girdi.data.basvuru_id, {
      durum: "reddedildi",
      ret_gerekcesi: girdi.data.ret_gerekcesi,
    });
  } catch (hata) {
    return hatayiYaz("basvuru-ret", hata);
  }
}
