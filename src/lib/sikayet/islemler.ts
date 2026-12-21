"use server";

import { revalidatePath } from "next/cache";
import { KISIT_ILETILERI, kisitIletisi } from "@/lib/etiketler";
import { alanHatasi, formVerisi, hatayiYaz, OTURUM_YOK, type Sonuc } from "@/lib/form/sonuc";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { HIZ_SINIRI_ILETISI, hizSiniriIcinde } from "@/lib/yetki/hiz-siniri";
import { islemOturumu } from "@/lib/yetki/oturum";
import { sikayetSemasi } from "./sema";

/** İlanı yöneticiye şikâyet eder. İlanı görüp göremediğini ve sahipliği RLS denetler. */
export async function ilanSikayetEt(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  try {
    const oturum = await islemOturumu();
    if (!oturum) return { tamam: false, hata: OTURUM_YOK };
    const girdi = sikayetSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const { gonderi_id, neden, aciklama } = girdi.data;
    if (!(await hizSiniriIcinde("sikayet", oturum.kullaniciId))) {
      return { tamam: false, hata: HIZ_SINIRI_ILETISI };
    }

    const supabase = await sunucuIstemcisi();
    const { error } = await supabase.from("ilan_sikayetleri").insert({
      gonderi_id,
      sikayet_eden_id: oturum.kullaniciId,
      neden,
      aciklama: aciklama || null,
    });
    if (error?.code === "PT429") return { tamam: false, hata: HIZ_SINIRI_ILETISI };
    if (error?.code === "42501") {
      return {
        tamam: false,
        hata: "Bu ilan şikâyet edilemez. İlan size ait ya da artık yayında değil.",
      };
    }
    if (error?.code === "23505") {
      return { tamam: false, hata: KISIT_ILETILERI.ilan_sikayetleri_bekleyen_tekil };
    }
    if (error) {
      const ileti = kisitIletisi(error.message);
      return ileti ? { tamam: false, hata: ileti } : hatayiYaz("ilan-sikayet", error);
    }
    revalidatePath("/yonetim", "layout");
    return {
      tamam: true,
      veri: "Şikâyetiniz yöneticiye iletildi. Sonucu bildirimlerinizde görürsünüz.",
    };
  } catch (hata) {
    return hatayiYaz("ilan-sikayet", hata);
  }
}
