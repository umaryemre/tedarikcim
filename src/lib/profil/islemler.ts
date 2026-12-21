"use server";

import { revalidatePath } from "next/cache";
import { vektorleriSonraTamamla } from "@/lib/ai/vektor";
import { kisitIletisi } from "@/lib/etiketler";
import { alanHatasi, formVerisi, hatayiYaz, OTURUM_YOK, type Sonuc } from "@/lib/form/sonuc";
import { SECILEBILIR_ROLLER } from "@/lib/kimlik/sema";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { hizSiniri } from "@/lib/yetki/hiz-siniri";
import { islemOturumu, rolVarMi } from "@/lib/yetki/oturum";
import { firmaSemasi, kisiselSemasi, rolSemasi, ureticiFirmaSemasi } from "./sema";

const OTURUMSUZ: Sonuc<never> = { tamam: false, hata: OTURUM_YOK };

export async function kisiselKaydet(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = kisiselSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const bekle = await hizSiniri("profil", oturum.kullaniciId);
    if (bekle) return bekle;

    const supabase = await sunucuIstemcisi();
    const { error } = await supabase
      .from("profiller")
      .update(girdi.data)
      .eq("id", oturum.kullaniciId);
    if (error) return hatayiYaz("profil", error);
  } catch (hata) {
    return hatayiYaz("profil", hata);
  }
  revalidatePath("/", "layout");
  return { tamam: true, veri: "Kişisel bilgileriniz kaydedildi." };
}

export async function rolleriKaydet(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = rolSemasi.safeParse(formVerisi(form, ["roller"]));
    if (!girdi.success) return alanHatasi(girdi.error);
    const bekle = await hizSiniri("profil", oturum.kullaniciId);
    if (bekle) return bekle;

    const istenen = girdi.data.roller;
    const eklenecek = istenen.filter((rol) => !oturum.roller.includes(rol));
    const kaldirilacak = SECILEBILIR_ROLLER.filter(
      (rol) => oturum.roller.includes(rol) && !istenen.includes(rol),
    );

    const supabase = await sunucuIstemcisi();
    // Önce eklenir: ikinci adım başarısız olursa hesap rolsüz kalmaz.
    if (eklenecek.length > 0) {
      const { error } = await supabase
        .from("kullanici_rolleri")
        .insert(eklenecek.map((rol) => ({ kullanici_id: oturum.kullaniciId, rol })));
      if (error) return hatayiYaz("rol-ekle", error);
    }
    if (kaldirilacak.length > 0) {
      const { error } = await supabase
        .from("kullanici_rolleri")
        .delete()
        .eq("kullanici_id", oturum.kullaniciId)
        .in("rol", kaldirilacak);
      if (error) return hatayiYaz("rol-kaldir", error);
    }
  } catch (hata) {
    return hatayiYaz("rol", hata);
  }
  revalidatePath("/", "layout");
  return { tamam: true, veri: "Hesap türünüz kaydedildi." };
}

export async function firmaKaydet(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    // Kapora oranı ve yetenekler yalnızca üreticiden kabul edilir; rol veritabanından gelir.
    const girdi = rolVarMi(oturum, "uretici")
      ? ureticiFirmaSemasi.safeParse(formVerisi(form, ["yetenekler"]))
      : firmaSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const bekle = await hizSiniri("profil", oturum.kullaniciId);
    if (bekle) return bekle;

    const supabase = await sunucuIstemcisi();
    const { data: guncellenen, error: guncellemeHatasi } = await supabase
      .from("firmalar")
      .update(girdi.data)
      .eq("sahip_id", oturum.kullaniciId)
      .select("id");
    let error = guncellemeHatasi;
    if (!error && guncellenen?.length === 0) {
      ({ error } = await supabase
        .from("firmalar")
        .insert({ ...girdi.data, sahip_id: oturum.kullaniciId }));
    }
    if (error?.code === "42501") {
      return {
        tamam: false,
        hata: "Firma bilgileri kaydedilmedi.",
        alanHatalari: { ad: "Doğrulanmış ya da başvurusu incelenen firmanın adı değiştirilemez." },
      };
    }
    if (error) {
      const ileti = kisitIletisi(error.message);
      return ileti ? { tamam: false, hata: ileti } : hatayiYaz("firma", error);
    }
    vektorleriSonraTamamla();
  } catch (hata) {
    return hatayiYaz("firma", hata);
  }
  revalidatePath("/", "layout");
  return { tamam: true, veri: "Firma bilgileriniz kaydedildi." };
}
