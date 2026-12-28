"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { alanHatasi, formVerisi, hatayiYaz, OTURUM_YOK, type Sonuc } from "@/lib/form/sonuc";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { hizSiniri } from "@/lib/yetki/hiz-siniri";
import { islemOturumu } from "@/lib/yetki/oturum";
import { teklifIstegiHatasi } from "./kurallar";
import { firmaSohbetiSemasi, teklifIsteSemasi } from "./sema";

const OTURUMSUZ: Sonuc<never> = { tamam: false, hata: OTURUM_YOK };

/** Firmayla doğrudan sohbeti açar (varsa olanı bulur) ve o sayfaya gider. */
export async function firmaSohbetiAc(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = firmaSohbetiSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const bekle = await hizSiniri("sohbet", oturum.kullaniciId);
    if (bekle) return bekle;

    // Firmaya ulaşılıp ulaşılamayacağını veritabanı işlevi denetler.
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase.rpc("firma_sohbeti_ac", {
      p_firma_id: girdi.data.firma_id,
    });
    if (error?.code === "42501") {
      return { tamam: false, hata: "Bu firmaya şu anda mesaj gönderilemiyor." };
    }
    if (error) return hatayiYaz("firma-sohbeti", error);
    hedef = `/mesajlar/${data}`;
  } catch (hata) {
    return hatayiYaz("firma-sohbeti", hata);
  }
  redirect(hedef);
}

/** Açık talep için firmadan teklif ister; firmaya bildirim gider. */
export async function teklifIste(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = teklifIsteSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const bekle = await hizSiniri("teklif_iste", oturum.kullaniciId);
    if (bekle) return bekle;

    const supabase = await sunucuIstemcisi();
    const { error } = await supabase.rpc("teklif_iste", {
      p_gonderi_id: girdi.data.gonderi_id,
      p_firma_id: girdi.data.firma_id,
    });
    if (error) {
      const ileti = teklifIstegiHatasi(error.code);
      return ileti ? { tamam: false, hata: ileti } : hatayiYaz("teklif-iste", error);
    }
    revalidatePath(`/firma/${girdi.data.firma_id}/teklif-iste`);
    return { tamam: true, veri: "Teklif isteğiniz firmaya iletildi." };
  } catch (hata) {
    return hatayiYaz("teklif-iste", hata);
  }
}
