import type { SupabaseClient } from "@supabase/supabase-js";
import { imlecYaz, type Imlec } from "@/lib/dogrulama/kurallar";
import type { Database } from "@/lib/supabase/veritabani";

export const TEKLIF_SAYFA_BOYU = 20;
/** Karşılaştırmaya gelen teklif sınırı; bekleyenler önce gelir. */
export const EN_COK_KARSILASTIRMA = 100;

/** Kullanıcının verdiği teklifler, yeniden eskiye. Verilen istemcinin yetkisiyle okur. */
export async function verilenTeklifler(
  istemci: SupabaseClient<Database>,
  {
    verenId,
    imlec,
    teklifId,
  }: {
    verenId: string;
    imlec: Imlec | null;
    /** Verilirse yalnızca bu teklif gelir (bildirimden açılınca). */
    teklifId?: string;
  },
) {
  let sorgu = istemci
    .from("teklifler")
    .select(
      `id, gonderi_id, birim_fiyat_kurus, en_az_adet, sure_gun, numune, numune_ucreti_kurus,
       kalip_maliyeti_kurus, durum, ret_nedeni, gecerlilik_tarihi, olusturulma,
       gonderi:gonderiler!teklifler_gonderi_id_fkey(id, baslik, tur, adet, durum),
       parca:gonderi_parcalari!teklifler_parca_fk(ad, adet), anlasma:anlasmalar(id)`,
    )
    .eq("veren_id", verenId)
    .order("olusturulma", { ascending: false })
    .order("id", { ascending: false })
    .limit(TEKLIF_SAYFA_BOYU + 1);
  if (teklifId) sorgu = sorgu.eq("id", teklifId);
  if (imlec) {
    sorgu = sorgu
      .lte("olusturulma", imlec.zaman)
      .or(`olusturulma.lt."${imlec.zaman}",id.lt.${imlec.id}`);
  }
  const { data, error } = await sorgu;
  if (error) throw new Error("Teklifler okunamadı.", { cause: error });

  const teklifler = data.slice(0, TEKLIF_SAYFA_BOYU);
  const son = teklifler.at(-1);
  return {
    teklifler,
    sonraki:
      data.length > TEKLIF_SAYFA_BOYU && son
        ? imlecYaz({ zaman: son.olusturulma, id: son.id })
        : null,
  };
}

export type VerilenTeklif = Awaited<ReturnType<typeof verilenTeklifler>>["teklifler"][number];

/**
 * Talep, parçaları ve gelen teklifler firmalarıyla tek sorguda. Geri çekilen
 * teklifler gelmez. Talebi göremeyene null döner; teklifleri RLS süzer.
 */
export async function karsilastirma(istemci: SupabaseClient<Database>, gonderiId: string) {
  const { data, error } = await istemci
    .from("gonderiler")
    .select(
      `id, sahip_id, tur, baslik, adet, durum,
       parcalar:gonderi_parcalari(id, ad, adet),
       teklifler!teklifler_gonderi_id_fkey(id, parca_id, birim_fiyat_kurus, en_az_adet, sure_gun,
         numune, numune_ucreti_kurus, kalip_maliyeti_kurus, kapora_orani, not_metni, durum, ret_nedeni,
         gecerlilik_tarihi, olusturulma, guncellenme, firma(id, ad, sehir, dogrulandi), anlasma:anlasmalar(id))`,
    )
    .eq("id", gonderiId)
    .neq("teklifler.durum", "geri_cekildi")
    .order("sira", { referencedTable: "gonderi_parcalari" })
    // Durum türünün sırası: beklemede, kabul, ret… Sınır aşılırsa karar bekleyenler kalır.
    .order("durum", { referencedTable: "teklifler" })
    .order("olusturulma", { referencedTable: "teklifler", ascending: false })
    .limit(EN_COK_KARSILASTIRMA, { referencedTable: "teklifler" })
    .maybeSingle();
  if (error) throw new Error("Teklifler okunamadı.", { cause: error });
  return data;
}

export type Karsilastirma = NonNullable<Awaited<ReturnType<typeof karsilastirma>>>;
export type GelenTeklif = Karsilastirma["teklifler"][number];
