"use server";

import { redirect } from "next/navigation";
import type { z } from "zod";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { kisitIletisi } from "@/lib/etiketler";
import { alanHatasi, formVerisi, hatayiYaz, OTURUM_YOK, type Sonuc } from "@/lib/form/sonuc";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { hizSiniri } from "@/lib/yetki/hiz-siniri";
import { islemOturumu, oturumOku } from "@/lib/yetki/oturum";
import { EN_COK_YANITSIZ, type MesajSayfasi } from "./kurallar";
import { mesajSayfasi, type ListedekiMesaj } from "./liste";
import { iletisimMaskele } from "./maskeleme";
import { mesajSayfasiSemasi, mesajSemasi, sohbetAcSemasi } from "./sema";

const OTURUMSUZ: Sonuc<never> = { tamam: false, hata: OTURUM_YOK };
const SOHBET_YOK: Sonuc<never> = { tamam: false, hata: "Bu sohbete yazma yetkiniz yok." };

/** Teklifin sohbetini açar (varsa olanı bulur) ve o sayfaya gider. */
export async function sohbetAc(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = sohbetAcSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const bekle = await hizSiniri("sohbet", oturum.kullaniciId);
    if (bekle) return bekle;

    // Taraf olma koşulunu, teklifi kilitleyen veritabanı işlevi denetler.
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase.rpc("sohbet_ac", { p_teklif_id: girdi.data.teklif_id });
    if (error?.code === "42501") {
      return { tamam: false, hata: "Bu teklif için yazışma yetkiniz yok." };
    }
    if (error?.code === "SH001") {
      return { tamam: false, hata: "Teklif kapandığı için yeni yazışma başlatılamaz." };
    }
    if (error) return hatayiYaz("sohbet-ac", error);
    hedef = `/mesajlar/${data}`;
  } catch (hata) {
    return hatayiYaz("sohbet-ac", hata);
  }
  redirect(hedef);
}

/**
 * Mesajı kaydeder ve kaydedilen halini döndürür. Anlaşma yoksa telefon ve IBAN
 * kayıttan önce gizlenir; ham numara ne veritabanına ne karşı tarafa ulaşır.
 */
export async function mesajGonder(
  ham: z.input<typeof mesajSemasi>,
): Promise<Sonuc<ListedekiMesaj>> {
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = mesajSemasi.safeParse(ham);
    if (!girdi.success) return { tamam: false, hata: girdi.error.issues[0].message };
    const { id, sohbet_id, icerik } = girdi.data;
    const bekle = await hizSiniri("mesaj", oturum.kullaniciId);
    if (bekle) return bekle;

    const supabase = await sunucuIstemcisi();
    const { data: sohbet, error: okumaHatasi } = await supabase
      .from("sohbetler")
      .select("anlasma_id")
      .eq("id", sohbet_id)
      .or(`alici_id.eq.${oturum.kullaniciId},saglayici_id.eq.${oturum.kullaniciId}`)
      .maybeSingle();
    if (okumaHatasi) return hatayiYaz("mesaj-gonder", okumaHatasi);
    if (!sohbet) return SOHBET_YOK;

    const { data, error } = await supabase
      .from("mesajlar")
      .insert({
        id,
        sohbet_id,
        gonderen_id: oturum.kullaniciId,
        icerik: sohbet.anlasma_id ? icerik : iletisimMaskele(icerik),
      })
      .select("id, gonderen_id, icerik, olusturulma")
      .single();
    if (!error) return { tamam: true, veri: data };

    // Sınır denetimi, yinelenen kimlikten önce çalışır.
    if (error.code === "23505" || error.code === "MS001") {
      // Önceki deneme kaydedilmiş, yanıtı tarayıcıya ulaşmamış.
      const { data: kayitli } = await supabase
        .from("mesajlar")
        .select("id, gonderen_id, icerik, olusturulma")
        .eq("id", id)
        .eq("sohbet_id", sohbet_id)
        .eq("gonderen_id", oturum.kullaniciId)
        .maybeSingle();
      if (kayitli) return { tamam: true, veri: kayitli };
    }
    if (error.code === "MS001") {
      return {
        tamam: false,
        hata: `Karşı taraf yanıtlayana kadar en fazla ${EN_COK_YANITSIZ} mesaj yazabilirsiniz.`,
      };
    }
    if (error.code === "42501") return SOHBET_YOK;
    const ileti = kisitIletisi(error.message);
    return ileti ? { tamam: false, hata: ileti } : hatayiYaz("mesaj-gonder", error);
  } catch (hata) {
    return hatayiYaz("mesaj-gonder", hata);
  }
}

/** En yeni sayfa ya da imleçten eskisi; RLS yalnızca sohbetin tarafına satır verir. */
export async function mesajlariGetir(
  ham: z.input<typeof mesajSayfasiSemasi>,
): Promise<Sonuc<MesajSayfasi>> {
  try {
    if (!(await oturumOku())) return OTURUMSUZ;
    const girdi = mesajSayfasiSemasi.safeParse(ham);
    const imlec = girdi.success ? imlecOku(girdi.data.imlec) : null;
    if (!girdi.success || (girdi.data.imlec !== null && !imlec)) {
      return { tamam: false, hata: "Mesajlar yüklenemedi. Sayfayı yenileyin." };
    }
    const veri = await mesajSayfasi(await sunucuIstemcisi(), {
      sohbetId: girdi.data.sohbet_id,
      imlec,
    });
    return { tamam: true, veri };
  } catch (hata) {
    return hatayiYaz("mesajlari-getir", hata);
  }
}

/** Karşı tarafın mesajlarını ve bu sohbetin bildirimini okundu yapar. */
export async function sohbetiOkunduYap(sohbetId: string): Promise<Sonuc<null>> {
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    const girdi = mesajSemasi.shape.sohbet_id.safeParse(sohbetId);
    if (!girdi.success) return SOHBET_YOK;
    const supabase = await sunucuIstemcisi();
    const sonuclar = await Promise.all([
      supabase
        .from("mesajlar")
        .update({ okundu: true })
        .eq("sohbet_id", girdi.data)
        .eq("okundu", false)
        .neq("gonderen_id", oturum.kullaniciId),
      supabase
        .from("bildirimler")
        .update({ okundu: true })
        .eq("kullanici_id", oturum.kullaniciId)
        .eq("baglanti", `/mesajlar/${girdi.data}`)
        .eq("okundu", false),
    ]);
    const hatali = sonuclar.find(({ error }) => error);
    return hatali ? hatayiYaz("sohbet-okundu", hatali.error) : { tamam: true, veri: null };
  } catch (hata) {
    return hatayiYaz("sohbet-okundu", hata);
  }
}
