import type { SupabaseClient } from "@supabase/supabase-js";
import { imlecYaz, type Imlec } from "@/lib/dogrulama/kurallar";
import type { Database } from "@/lib/supabase/veritabani";

export const AKIS_SAYFA_BOYU = 20;

type AkisSecenekleri = {
  imlec: Imlec | null;
  /** Verilirse yalnızca bu kullanıcının ilanları, her durumda. */
  sahipId?: string;
};

/**
 * Akışın bir sayfası, yeniden eskiye. Kimin neyi göreceğine burada değil,
 * verilen istemcinin yetkisiyle RLS karar verir. İstemci dışarıdan alınır;
 * yetki testleri aynı sorguyu farklı hesaplarla çalıştırır.
 */
export async function akisSayfasi(
  istemci: SupabaseClient<Database>,
  { imlec, sahipId }: AkisSecenekleri,
) {
  let sorgu = istemci
    .from("gonderiler")
    .select(
      `id, tur, baslik, adet, sehir, gorunurluk, durum, olusturulma,
       kategori:kategoriler(ad), firma(ad, dogrulandi), gorseller:gonderi_gorselleri(yol)`,
    )
    .eq("gorseller.sira", 0)
    .order("olusturulma", { ascending: false })
    .order("id", { ascending: false })
    .limit(AKIS_SAYFA_BOYU + 1);
  sorgu = sahipId ? sorgu.eq("sahip_id", sahipId) : sorgu.eq("durum", "yayinda");
  if (imlec) {
    // İlk koşul dizinin doğru yerden başlamasını sağlar; ikincisi aynı anda
    // açılan ilanları kimliğe göre ayırır.
    sorgu = sorgu
      .lte("olusturulma", imlec.zaman)
      .or(`olusturulma.lt."${imlec.zaman}",id.lt.${imlec.id}`);
  }
  const { data, error } = await sorgu;
  if (error) throw new Error("Akış okunamadı.", { cause: error });

  const gonderiler = data.slice(0, AKIS_SAYFA_BOYU);
  const son = gonderiler.at(-1);
  return {
    gonderiler,
    sonraki:
      data.length > AKIS_SAYFA_BOYU && son
        ? imlecYaz({ zaman: son.olusturulma, id: son.id })
        : null,
  };
}

export type AkisGonderisi = Awaited<ReturnType<typeof akisSayfasi>>["gonderiler"][number];
