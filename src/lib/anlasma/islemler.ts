"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { dosyaTuruBul } from "@/lib/dogrulama/kurallar";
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
import { yonetimIstemcisi } from "@/lib/supabase/yonetim";
import { HIZ_SINIRI_ILETISI, hizSiniriIcinde } from "@/lib/yetki/hiz-siniri";
import { oturumOku } from "@/lib/yetki/oturum";
import { eylemDurumu } from "./kurallar";
import { gecisSemasi, GEREKCE_KISA, kaporaSemasi } from "./sema";

const DEPO = "dekontlar";
const OTURUMSUZ: Sonuc<never> = { tamam: false, hata: OTURUM_YOK };
const COK_DENEME: Sonuc<never> = { tamam: false, hata: HIZ_SINIRI_ILETISI };
const YETKISIZ: Sonuc<never> = {
  tamam: false,
  hata: "Bu adımı siz yapamazsınız. Sıra karşı tarafta olabilir; sayfayı yenileyin.",
};
const DEGISMIS: Sonuc<never> = {
  tamam: false,
  hata: "Sipariş siz bakarken değişti ya da bu adım zaten kaydedildi. Sayfayı yenileyin.",
};

const alan = (ad: string, ileti: string): Sonuc<never> => ({
  tamam: false,
  hata: ALAN_HATASI,
  alanHatalari: { [ad]: ileti },
});

/** Geçiş işlevlerinin hata kodlarını Türkçe sonuca çevirir. */
function gecisHatasi(eylem: string, hata: { code: string; message: string }): Sonuc<never> {
  switch (hata.code) {
    case "42501":
      return YETKISIZ;
    case "AN001":
    case "AN002":
      return DEGISMIS;
    case "AN003":
      return alan("aciklama", GEREKCE_KISA);
  }
  const ileti = kisitIletisi(hata.message);
  return ileti ? { tamam: false, hata: ileti } : hatayiYaz(eylem, hata);
}

function sayfalariYenile(anlasmaId: string) {
  revalidatePath("/anlasmalar");
  revalidatePath(`/anlasmalar/${anlasmaId}`);
}

/**
 * Kapora gönderimi dışındaki bütün adımlar. Yetkiyi, sırayı ve sürümü, anlaşmayı
 * kilitleyen veritabanı işlevi denetler; işlev kullanıcının oturumuyla çağrılır.
 */
export async function anlasmayiIlerlet(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await oturumOku();
    if (!oturum) return OTURUMSUZ;
    const girdi = gecisSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const { anlasma_id, surum, eylem, aciklama } = girdi.data;
    if (!(await hizSiniriIcinde("anlasma", oturum.kullaniciId))) return COK_DENEME;

    const supabase = await sunucuIstemcisi();
    const { error } = await supabase.rpc("anlasma_ilerlet", {
      p_anlasma_id: anlasma_id,
      p_yeni: eylemDurumu(eylem),
      p_surum: surum,
      p_aciklama: aciklama,
    });
    if (error) return gecisHatasi("anlasma-ilerlet", error);
    sayfalariYenile(anlasma_id);
    // İptal, ilanın kapsamını yeniden teklife açar.
    if (eylem === "iptal") revalidatePath("/gonderi/[id]", "layout");
    hedef = `/anlasmalar/${anlasma_id}?sonuc=${eylem}`;
  } catch (hata) {
    return hatayiYaz("anlasma-ilerlet", hata);
  }
  redirect(hedef);
}

/** Alıcının "gönderdim" kaydı. Tutar formdan alınmaz; anlaşmada sabittir. */
export async function kaporaBildir(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await oturumOku();
    if (!oturum) return OTURUMSUZ;
    const girdi = kaporaSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const { anlasma_id, surum, gonderim_tarihi, dekont } = girdi.data;
    if (!(await hizSiniriIcinde("anlasma", oturum.kullaniciId))) return COK_DENEME;

    // Dosya yüklenmeden önceki denetim; asıl karar kilit altında kapora_gonder'dedir.
    const supabase = await sunucuIstemcisi();
    const { data: anlasma, error: okumaHatasi } = await supabase
      .from("anlasmalar")
      .select("durum")
      .eq("id", anlasma_id)
      .eq("alici_id", oturum.kullaniciId)
      .maybeSingle();
    if (okumaHatasi) return hatayiYaz("kapora-gonder", okumaHatasi);
    if (!anlasma) return YETKISIZ;
    if (anlasma.durum !== "anlasildi") return DEGISMIS;

    let yol: string | undefined;
    if (dekont) {
      const baytlar = new Uint8Array(await dekont.arrayBuffer());
      const tur = dosyaTuruBul(baytlar);
      if (!tur) {
        return alan("dekont", "Dosyanın içeriği PDF, JPG ya da PNG değil. Başka bir dosya seçin.");
      }
      // Yol sunucuda üretilir; kullanıcının dosya adı kullanılmaz.
      yol = `${oturum.kullaniciId}/${anlasma_id}/${randomUUID()}.${tur.uzanti}`;
      const yukleme = await supabase.storage
        .from(DEPO)
        .upload(yol, baytlar, { contentType: tur.mime });
      if (yukleme.error) return hatayiYaz("dekont-yukle", yukleme.error);
    }

    const { error } = await supabase.rpc("kapora_gonder", {
      p_anlasma_id: anlasma_id,
      p_surum: surum,
      p_gonderim_tarihi: gonderim_tarihi,
      p_dekont_yolu: yol,
    });
    if (error) {
      // Kod varsa veritabanı işlemi geri almıştır; sahipsiz dosya silinir. Bağlantı
      // koptuysa kayıt yazılmış olabilir, dosyaya dokunulmaz.
      if (yol && error.code) {
        const silme = await yonetimIstemcisi().storage.from(DEPO).remove([yol]);
        if (silme.error) hatayiYaz("dekont-temizle", silme.error);
      }
      const tarihHatasi = error.message.includes("kapora_kayitlari_tarih_aralik");
      if (tarihHatasi) return alan("gonderim_tarihi", kisitIletisi(error.message)!);
      return gecisHatasi("kapora-gonder", error);
    }
    sayfalariYenile(anlasma_id);
    hedef = `/anlasmalar/${anlasma_id}?sonuc=kapora_gonder`;
  } catch (hata) {
    return hatayiYaz("kapora-gonder", hata);
  }
  redirect(hedef);
}
