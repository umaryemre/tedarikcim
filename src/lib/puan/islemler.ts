"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { kisitIletisi } from "@/lib/etiketler";
import { alanHatasi, formVerisi, hatayiYaz, OTURUM_YOK, type Sonuc } from "@/lib/form/sonuc";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { HIZ_SINIRI_ILETISI, hizSiniriIcinde } from "@/lib/yetki/hiz-siniri";
import { islemOturumu } from "@/lib/yetki/oturum";
import { ortalama } from "./kurallar";
import { PUAN_SEMALARI } from "./sema";

/**
 * Tamamlanan siparişte karşı tarafa puan verir. Hangi taraf olunduğu ve kimin
 * puanlandığı formdan değil anlaşmadan okunur. Durumu, süreyi ve tek puan kuralını
 * veritabanı ikinci kez denetler.
 */
export async function puanVer(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let anlasmaId: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return { tamam: false, hata: OTURUM_YOK };
    const kimlik = z.uuid().safeParse(form.get("anlasma_id"));
    if (!kimlik.success) return { tamam: false, hata: "Anlaşma bulunamadı." };
    anlasmaId = kimlik.data;

    const supabase = await sunucuIstemcisi();
    const { data: anlasma, error: okumaHatasi } = await supabase
      .from("anlasmalar")
      .select("alici_id, saglayici_id, durum")
      .eq("id", anlasmaId)
      .maybeSingle();
    if (okumaHatasi) return hatayiYaz("puan-ver", okumaHatasi);
    const alici = anlasma?.alici_id === oturum.kullaniciId;
    if (!anlasma || (!alici && anlasma.saglayici_id !== oturum.kullaniciId)) {
      return { tamam: false, hata: "Yalnızca tarafı olduğunuz anlaşmaya puan verebilirsiniz." };
    }
    if (anlasma.durum !== "tamamlandi") {
      return { tamam: false, hata: "Puan, sipariş tamamlandıktan sonra verilir." };
    }

    const girdi = PUAN_SEMALARI[alici ? "alici" : "saglayici"].safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    if (!(await hizSiniriIcinde("anlasma", oturum.kullaniciId))) {
      return { tamam: false, hata: HIZ_SINIRI_ILETISI };
    }

    const { anlasma_id, yorum, ...olcutler } = girdi.data;
    const { error } = await supabase.from("puanlar").insert({
      anlasma_id,
      puanlayan_id: oturum.kullaniciId,
      puanlanan_id: alici ? anlasma.saglayici_id : anlasma.alici_id,
      ...olcutler,
      puan: ortalama(Object.values(olcutler))!,
      yorum: yorum || null,
    });
    if (error?.code === "PU001") {
      return { tamam: false, hata: "Bu sipariş için puan verme süresi doldu." };
    }
    if (error) {
      const ileti = kisitIletisi(error.message);
      return ileti ? { tamam: false, hata: ileti } : hatayiYaz("puan-ver", error);
    }
  } catch (hata) {
    return hatayiYaz("puan-ver", hata);
  }
  revalidatePath(`/anlasmalar/${anlasmaId}`);
  revalidatePath("/firma/[id]", "page");
  redirect(`/anlasmalar/${anlasmaId}?sonuc=puan`);
}
