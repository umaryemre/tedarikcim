import type { SupabaseClient } from "@supabase/supabase-js";
import { imlecYaz, type Imlec } from "@/lib/dogrulama/kurallar";
import type { Database } from "@/lib/supabase/veritabani";

export const KATALOG_SAYFA_BOYU = 20;

type KatalogSecenekleri = {
  imlec: Imlec | null;
  /** Verilirse yalnızca bu toptancının ürünleri. */
  sahipId?: string;
  /** Katalogdan kaldırılanlar da istenir; RLS bunları yalnızca sahibine verir. */
  pasifler?: boolean;
};

/**
 * Kataloğun bir sayfası, yeniden eskiye. `akisSayfasi` gibi verilen istemcinin
 * yetkisiyle okur.
 */
export async function katalogSayfasi(
  istemci: SupabaseClient<Database>,
  { imlec, sahipId, pasifler = false }: KatalogSecenekleri,
) {
  let sorgu = istemci
    .from("stok_urunleri")
    .select(
      `id, ad, birim, stok_adedi, gorsel_yolu, aktif, olusturulma,
       kategori:kategoriler(ad), firma(ad, dogrulandi),
       kademeler:fiyat_kademeleri(en_az_adet, birim_fiyat_kurus)`,
    )
    .order("olusturulma", { ascending: false })
    .order("id", { ascending: false })
    .limit(KATALOG_SAYFA_BOYU + 1);
  if (sahipId) sorgu = sorgu.eq("sahip_id", sahipId);
  if (!pasifler) sorgu = sorgu.eq("aktif", true);
  if (imlec) {
    sorgu = sorgu
      .lte("olusturulma", imlec.zaman)
      .or(`olusturulma.lt."${imlec.zaman}",id.lt.${imlec.id}`);
  }
  const { data, error } = await sorgu;
  if (error) throw new Error("Katalog okunamadı.", { cause: error });

  const urunler = data.slice(0, KATALOG_SAYFA_BOYU);
  const son = urunler.at(-1);
  return {
    urunler,
    sonraki:
      data.length > KATALOG_SAYFA_BOYU && son
        ? imlecYaz({ zaman: son.olusturulma, id: son.id })
        : null,
  };
}
