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
import { islemOturumu } from "@/lib/yetki/oturum";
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
 * Kapora gönderimi ve itiraz dışındaki bütün adımlar. Yetkiyi, sırayı ve sürümü, anlaşmayı
 * kilitleyen veritabanı işlevi denetler; işlev kullanıcının oturumuyla çağrılır.
 */
export async function anlasmayiIlerlet(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await islemOturumu();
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
    const oturum = await islemOturumu();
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
      const klasor = `${oturum.kullaniciId}/${anlasma_id}`;
      const yukleme = await belgeYukle(supabase, { depo: DEPO, klasor, alan: "dekont", dosya: dekont });
      if ("hata" in yukleme) return yukleme.hata;
      yol = yukleme.yol;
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
      if (yol && error.code) await belgeSil(DEPO, yol);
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
