import type { SupabaseClient } from "@supabase/supabase-js";
import { imlecYaz, type Imlec } from "@/lib/dogrulama/kurallar";
import type { Database } from "@/lib/supabase/veritabani";
import type { KullaniciFiltresi } from "./sema";

type Istemci = SupabaseClient<Database>;

export const YONETIM_SAYFA_BOYU = 20;
/** İlanın dosyasında gösterilen en çok şikâyet. */
export const EN_COK_SIKAYET = 50;

/** Bekleyen işlerin sayısı, tek sorguda. Yönetici olmayana veritabanı hata verir. */
export async function yonetimOzeti(istemci: Istemci) {
  const { data, error } = await istemci.rpc("yonetim_ozeti").single();
  if (error) throw new Error("Özet okunamadı.", { cause: error });
  return data;
}

export type SikayetBolumu = "yeni" | "incelenen";

/** Yeni şikâyetler eskiden yeniye, incelenenler yeniden eskiye. */
export async function sikayetListesi(
  istemci: Istemci,
  { bolum, imlec }: { bolum: SikayetBolumu; imlec: Imlec | null },
) {
  const yeni = bolum === "yeni";
  const sutun = yeni ? "olusturulma" : "karar_zamani";
  let sorgu = istemci
    .from("ilan_sikayetleri")
    .select("id, neden, durum, olusturulma, karar_zamani, gonderi:gonderiler!inner(id, baslik, durum)")
    .order(sutun, { ascending: yeni })
    .order("id", { ascending: yeni })
    .limit(YONETIM_SAYFA_BOYU + 1);
  sorgu = yeni ? sorgu.eq("durum", "yeni") : sorgu.neq("durum", "yeni");
  if (imlec) {
    const yon = yeni ? "gt" : "lt";
    sorgu = sorgu.or(
      `${sutun}.${yon}."${imlec.zaman}",and(${sutun}.eq."${imlec.zaman}",id.${yon}.${imlec.id})`,
    );
  }
  const { data, error } = await sorgu;
  if (error) throw new Error("Şikâyetler okunamadı.", { cause: error });

  const sikayetler = data.slice(0, YONETIM_SAYFA_BOYU);
  const son = sikayetler.at(-1);
  const zaman = son && (yeni ? son.olusturulma : son.karar_zamani);
  return {
    sikayetler,
    sonraki: data.length > YONETIM_SAYFA_BOYU && zaman ? imlecYaz({ zaman, id: son.id }) : null,
  };
}

export type ListedekiSikayet = Awaited<ReturnType<typeof sikayetListesi>>["sikayetler"][number];

/** İlanın şikâyetleri, yeniden eskiye. */
export async function ilanSikayetleri(istemci: Istemci, gonderiId: string) {
  const { data, error } = await istemci
    .from("ilan_sikayetleri")
    .select(
      `id, neden, aciklama, durum, karar_gerekcesi, karar_zamani, olusturulma,
       eden:profiller!ilan_sikayetleri_sikayet_eden_id_fkey(id, ad_soyad)`,
    )
    .eq("gonderi_id", gonderiId)
    .order("olusturulma", { ascending: false })
    .limit(EN_COK_SIKAYET);
  if (error) throw new Error("Şikâyetler okunamadı.", { cause: error });
  return data;
}

export type IlanSikayeti = Awaited<ReturnType<typeof ilanSikayetleri>>[number];

const KULLANICI_SUTUNLARI = `id, ad_soyad, telefon, olusturulma, askiya_alinma, aski_gerekcesi,
  roller:kullanici_rolleri(rol), firma:firmalar(id, ad, sehir, dogrulandi)` as const;

/** Kullanıcılar, yeni kaydolan önde. Ad ve firma adında arar. */
export async function kullaniciListesi(
  istemci: Istemci,
  { filtre, imlec }: { filtre: KullaniciFiltresi; imlec: Imlec | null },
) {
  const tablodan = () => istemci.from("profiller").select(KULLANICI_SUTUNLARI);
  // İşlev profiller satırı döndürdüğü için iki sorgu aynı biçimdedir (bkz. akis.ts).
  const aramadan = () =>
    istemci.rpc("kullanici_ara", { p_metin: filtre.ara }).select(KULLANICI_SUTUNLARI) as unknown as ReturnType<
      typeof tablodan
    >;
  let sorgu = (filtre.ara ? aramadan() : tablodan())
    .order("olusturulma", { ascending: false })
    .order("id", { ascending: false })
    .limit(YONETIM_SAYFA_BOYU + 1);
  if (filtre.askida) sorgu = sorgu.not("askiya_alinma", "is", null);
  if (imlec) {
    sorgu = sorgu
      .lte("olusturulma", imlec.zaman)
      .or(`olusturulma.lt."${imlec.zaman}",id.lt.${imlec.id}`);
  }
  const { data, error } = await sorgu;
  if (error) throw new Error("Kullanıcılar okunamadı.", { cause: error });

  const kullanicilar = data.slice(0, YONETIM_SAYFA_BOYU);
  const son = kullanicilar.at(-1);
  return {
    kullanicilar,
    sonraki:
      data.length > YONETIM_SAYFA_BOYU && son
        ? imlecYaz({ zaman: son.olusturulma, id: son.id })
        : null,
  };
}

export type ListedekiKullanici = Awaited<ReturnType<typeof kullaniciListesi>>["kullanicilar"][number];

export async function kullaniciAyrintisi(istemci: Istemci, id: string) {
  const { data, error } = await istemci
    .from("profiller")
    .select(KULLANICI_SUTUNLARI)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Kullanıcı okunamadı.", { cause: error });
  return data;
}
