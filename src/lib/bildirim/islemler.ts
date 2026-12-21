"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formVerisi, GENEL_HATA, hatayiYaz, OTURUM_YOK, type Sonuc } from "@/lib/form/sonuc";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { islemOturumu, oturumOku } from "@/lib/yetki/oturum";
import { guvenliYol } from "@/lib/yetki/yollar";
import { bildirimSemasi } from "./sema";

const YOL = "/bildirimler";

/**
 * Bildirimi okundu yapar ve ilgili kaydı açar. RLS yalnızca sahibine izin verir.
 * Askıdaki hesap yazamaz; bildirim okundu yapılmadan açılır.
 */
export async function bildirimiAc(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await oturumOku();
    if (!oturum) return { tamam: false, hata: OTURUM_YOK };
    const girdi = bildirimSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return { tamam: false, hata: GENEL_HATA };
    const supabase = await sunucuIstemcisi();
    const tablo = supabase.from("bildirimler");
    const { data, error } = await (oturum.aski
      ? tablo.select("baglanti")
      : tablo.update({ okundu: true }).select("baglanti")
    )
      .eq("id", girdi.data.bildirim_id)
      .eq("kullanici_id", oturum.kullaniciId)
      .maybeSingle();
    if (error) return hatayiYaz("bildirim-ac", error);
    if (!data) return { tamam: false, hata: "Bildirim bulunamadı. Sayfayı yenileyin." };
    revalidatePath(YOL);
    hedef = guvenliYol(data.baglanti, YOL);
  } catch (hata) {
    return hatayiYaz("bildirim-ac", hata);
  }
  redirect(hedef);
}

export async function tumunuOkunduYap(): Promise<Sonuc> {
  try {
    const oturum = await islemOturumu();
    if (!oturum) return { tamam: false, hata: OTURUM_YOK };
    const supabase = await sunucuIstemcisi();
    const { error } = await supabase
      .from("bildirimler")
      .update({ okundu: true })
      .eq("kullanici_id", oturum.kullaniciId)
      .eq("okundu", false);
    if (error) return hatayiYaz("bildirim-tumu", error);
    revalidatePath(YOL);
    return { tamam: true, veri: "Bütün bildirimler okundu olarak işaretlendi." };
  } catch (hata) {
    return hatayiYaz("bildirim-tumu", hata);
  }
}
