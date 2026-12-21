"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { kisitIletisi } from "@/lib/etiketler";
import { belgeSil, belgeYukle } from "@/lib/form/dosya";
import {
  ALAN_HATASI,
  alanHatasi,
  formVerisi,
  hatayiYaz,
  OTURUM_YOK,
  type Sonuc,
} from "@/lib/form/sonuc";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { HIZ_SINIRI_ILETISI, hizSiniriIcinde } from "@/lib/yetki/hiz-siniri";
import { islemOturumu, rolVarMi } from "@/lib/yetki/oturum";
import { ACIKLAMA_KISA, GEREKCE_KISA, itirazSemasi, kararSemasi, yanitSemasi } from "./sema";

const DEPO = "itiraz-ekleri";
const OTURUMSUZ: Sonuc<never> = { tamam: false, hata: OTURUM_YOK };
const COK_DENEME: Sonuc<never> = { tamam: false, hata: HIZ_SINIRI_ILETISI };
const YETKISIZ: Sonuc<never> = {
  tamam: false,
  hata: "Bu işlemi siz yapamazsınız. Sayfayı yenileyip durumu kontrol edin.",
};
const DEGISMIS: Sonuc<never> = {
  tamam: false,
  hata: "Sipariş ya da itiraz siz bakarken değişti. Sayfayı yenileyin.",
};

/** İtiraz işlevlerinin hata kodlarını Türkçe sonuca çevirir. */
function itirazHatasi(
  eylem: string,
  hata: { code: string; message: string },
  kisa: { alan: string; ileti: string },
): Sonuc<never> {
  switch (hata.code) {
    case "42501":
      return YETKISIZ;
    case "AN001":
    case "AN002":
    case "IT001":
      return DEGISMIS;
    case "AN003":
      return { tamam: false, hata: ALAN_HATASI, alanHatalari: { [kisa.alan]: kisa.ileti } };
  }
  const ileti = kisitIletisi(hata.message);
  return ileti ? { tamam: false, hata: ileti } : hatayiYaz(eylem, hata);
}

function sayfalariYenile(anlasmaId: string) {
  revalidatePath("/anlasmalar");
  revalidatePath(`/anlasmalar/${anlasmaId}`);
  revalidatePath("/yonetim/itirazlar", "layout");
}

/** Siparişi durduran itiraz. Sırayı ve sürümü, anlaşmayı kilitleyen veritabanı işlevi denetler. */
export async function itirazAc(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = itirazSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const { anlasma_id, surum, neden, aciklama, ek } = girdi.data;
    if (!(await hizSiniriIcinde("anlasma", oturum.kullaniciId))) return COK_DENEME;

    // Dosya yüklenmeden önceki denetim; asıl karar kilit altında itiraz_ac'tadır.
    const supabase = await sunucuIstemcisi();
    const { data: anlasma, error: okumaHatasi } = await supabase
      .from("anlasmalar")
      .select("alici_id, saglayici_id")
      .eq("id", anlasma_id)
      .maybeSingle();
    if (okumaHatasi) return hatayiYaz("itiraz-ac", okumaHatasi);
    if (![anlasma?.alici_id, anlasma?.saglayici_id].includes(oturum.kullaniciId)) return YETKISIZ;

    let yol: string | undefined;
    if (ek) {
      const klasor = `${oturum.kullaniciId}/${anlasma_id}`;
      const yukleme = await belgeYukle(supabase, { depo: DEPO, klasor, alan: "ek", dosya: ek });
      if ("hata" in yukleme) return yukleme.hata;
      yol = yukleme.yol;
    }
    const { error } = await supabase.rpc("itiraz_ac", {
      p_anlasma_id: anlasma_id,
      p_surum: surum,
      p_neden: neden,
      p_aciklama: aciklama,
      p_ek_yolu: yol,
    });
    if (error) {
      // Kod yoksa bağlantı kopmuştur; kayıt yazılmış olabilir, dosyaya dokunulmaz.
      if (yol && error.code) await belgeSil(DEPO, yol);
      return itirazHatasi("itiraz-ac", error, { alan: "aciklama", ileti: ACIKLAMA_KISA });
    }
    sayfalariYenile(anlasma_id);
    hedef = `/anlasmalar/${anlasma_id}?sonuc=itiraz`;
  } catch (hata) {
    return hatayiYaz("itiraz-ac", hata);
  }
  redirect(hedef);
}

/** Karşı tarafın itiraza tek yanıtı. */
export async function itirazYanitla(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = yanitSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const { itiraz_id, yanit, ek } = girdi.data;
    if (!(await hizSiniriIcinde("anlasma", oturum.kullaniciId))) return COK_DENEME;

    const supabase = await sunucuIstemcisi();
    const { data: itiraz, error: okumaHatasi } = await supabase
      .from("itirazlar")
      .select("anlasma_id, acan_id, durum, anlasma:anlasmalar!inner(alici_id, saglayici_id)")
      .eq("id", itiraz_id)
      .not("olay_id", "is", null)
      .maybeSingle();
    if (okumaHatasi) return hatayiYaz("itiraz-yanitla", okumaHatasi);
    const taraflar = itiraz ? [itiraz.anlasma.alici_id, itiraz.anlasma.saglayici_id] : [];
    if (!itiraz || itiraz.acan_id === oturum.kullaniciId || !taraflar.includes(oturum.kullaniciId)) {
      return YETKISIZ;
    }
    if (itiraz.durum !== "acik") return DEGISMIS;

    let yol: string | undefined;
    if (ek) {
      const klasor = `${oturum.kullaniciId}/${itiraz.anlasma_id}`;
      const yukleme = await belgeYukle(supabase, { depo: DEPO, klasor, alan: "ek", dosya: ek });
      if ("hata" in yukleme) return yukleme.hata;
      yol = yukleme.yol;
    }
    const { error } = await supabase.rpc("itiraz_yanitla", {
      p_itiraz_id: itiraz_id,
      p_yanit: yanit,
      p_ek_yolu: yol,
    });
    if (error) {
      if (yol && error.code) await belgeSil(DEPO, yol);
      return itirazHatasi("itiraz-yanitla", error, { alan: "yanit", ileti: ACIKLAMA_KISA });
    }
    sayfalariYenile(itiraz.anlasma_id);
    hedef = `/anlasmalar/${itiraz.anlasma_id}?sonuc=itiraz_yaniti`;
  } catch (hata) {
    return hatayiYaz("itiraz-yanitla", hata);
  }
  redirect(hedef);
}

/** Yöneticinin gerekçeli kararı; siparişin yeni durumunu ve bildirimleri veritabanı yazar. */
export async function itirazKararVer(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = kararSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    if (!rolVarMi(oturum, "yonetici")) {
      return { tamam: false, hata: "Bu işlemi yalnızca yönetici yapabilir." };
    }
    const { itiraz_id, sonuc, gerekce } = girdi.data;
    const supabase = await sunucuIstemcisi();
    const { error } = await supabase.rpc("itiraz_karar_ver", {
      p_itiraz_id: itiraz_id,
      p_sonuc: sonuc,
      p_gerekce: gerekce,
    });
    if (error) return itirazHatasi("itiraz-karar", error, { alan: "gerekce", ileti: GEREKCE_KISA });
    hedef = `/yonetim/itirazlar/${itiraz_id}?sonuc=karar`;
  } catch (hata) {
    return hatayiYaz("itiraz-karar", hata);
  }
  // Anlaşma, ilanın kapsamı, firma profili ve bildirim sayısı birlikte değişir.
  revalidatePath("/", "layout");
  redirect(hedef);
}
