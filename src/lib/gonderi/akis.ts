import type { SupabaseClient } from "@supabase/supabase-js";
import { imlecYaz, type Imlec } from "@/lib/dogrulama/kurallar";
import type { Database } from "@/lib/supabase/veritabani";
import type { GonderiTuru } from "./kurallar";

export const AKIS_SAYFA_BOYU = 20;

const SUTUNLAR = `id, tur, baslik, adet, sehir, gorunurluk, durum, olusturulma,
  kategori:kategoriler(ad), firma(ad, dogrulandi), gorseller:gonderi_gorselleri(yol)`;

export type AkisSecenekleri = {
  imlec: Imlec | null;
  /** Verilirse yalnızca bu kullanıcının ilanları, her durumda. */
  sahipId?: string;
  /** Başlık ve açıklamada aranan sözcükler. */
  ara?: string;
  tur?: GonderiTuru;
  kategoriId?: string;
  /** Yalnızca doğrulanmış firmaların ilanları. */
  dogrulanmis?: boolean;
  /** Koşula uyan ilanları sayar; ilk sayfada kullanılır. */
  say?: boolean;
};

/**
 * Akışın bir sayfası, yeniden eskiye. Kimin neyi göreceğine burada değil,
 * verilen istemcinin yetkisiyle RLS karar verir; arama sonucu ve sayı da aynı
 * kuraldan geçer. İstemci dışarıdan alınır; yetki testleri aynı sorguyu farklı
 * hesaplarla çalıştırır.
 */
export async function akisSayfasi(
  istemci: SupabaseClient<Database>,
  { imlec, sahipId, ara, tur, kategoriId, dogrulanmis, say }: AkisSecenekleri,
) {
  const sayim = say ? ({ count: "exact" } as const) : undefined;
  const tablodan = () => istemci.from("gonderiler").select(SUTUNLAR, sayim);
  // Arama metni parametredir; Türkçe eşleşme veritabanındaki işlevdedir. İşlev
  // gonderiler satırı döndürdüğü için iki sorgu aynı biçimdedir.
  const aramadan = (metin: string) =>
    istemci.rpc("gonderi_ara", { p_metin: metin }, sayim).select(SUTUNLAR) as unknown as ReturnType<
      typeof tablodan
    >;

  let sorgu = (ara ? aramadan(ara) : tablodan())
    .eq("gorseller.sira", 0)
    .order("olusturulma", { ascending: false })
    .order("id", { ascending: false })
    .limit(AKIS_SAYFA_BOYU + 1);
  sorgu = sahipId ? sorgu.eq("sahip_id", sahipId) : sorgu.eq("durum", "yayinda");
  if (tur) sorgu = sorgu.eq("tur", tur);
  if (kategoriId) sorgu = sorgu.eq("kategori_id", kategoriId);
  // İlk koşul firmayı süzer, ikincisi firması kalmayan ilanı eler.
  if (dogrulanmis) sorgu = sorgu.eq("firma.dogrulandi", true).not("firma", "is", null);
  if (imlec) {
    // İlk koşul dizinin doğru yerden başlamasını sağlar; ikincisi aynı anda
    // açılan ilanları kimliğe göre ayırır.
    sorgu = sorgu
      .lte("olusturulma", imlec.zaman)
      .or(`olusturulma.lt."${imlec.zaman}",id.lt.${imlec.id}`);
  }
  const { data, error, count } = await sorgu;
  if (error) throw new Error("Akış okunamadı.", { cause: error });

  const gonderiler = data.slice(0, AKIS_SAYFA_BOYU);
  const son = gonderiler.at(-1);
  return {
    gonderiler,
    toplam: count,
    sonraki:
      data.length > AKIS_SAYFA_BOYU && son
        ? imlecYaz({ zaman: son.olusturulma, id: son.id })
        : null,
  };
}

/** Verilen ilanların akış kartı bilgileri. Görme yetkisi olmayan ilan RLS'te elenir. */
export async function ilanKartlari(istemci: SupabaseClient<Database>, idler: string[]) {
  if (idler.length === 0) return [];
  const { data, error } = await istemci
    .from("gonderiler")
    .select(SUTUNLAR)
    .eq("gorseller.sira", 0)
    .eq("durum", "yayinda")
    .in("id", idler);
  if (error) throw new Error("İlanlar okunamadı.", { cause: error });
  return data;
}

export type AkisGonderisi = Awaited<ReturnType<typeof akisSayfasi>>["gonderiler"][number];
