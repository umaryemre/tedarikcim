import type { SupabaseClient } from "@supabase/supabase-js";
import { imlecYaz, type Imlec } from "@/lib/dogrulama/kurallar";
import type { Database } from "@/lib/supabase/veritabani";

export const BILDIRIM_SAYFA_BOYU = 20;

/** Kullanıcının bildirimleri, yeniden eskiye. */
export async function bildirimListesi(
  istemci: SupabaseClient<Database>,
  { kullaniciId, imlec }: { kullaniciId: string; imlec: Imlec | null },
) {
  let sorgu = istemci
    .from("bildirimler")
    .select("id, tur, baslik, govde, okundu, olusturulma")
    .eq("kullanici_id", kullaniciId)
    .order("olusturulma", { ascending: false })
    .order("id", { ascending: false })
    .limit(BILDIRIM_SAYFA_BOYU + 1);
  if (imlec) {
    sorgu = sorgu
      .lte("olusturulma", imlec.zaman)
      .or(`olusturulma.lt."${imlec.zaman}",id.lt.${imlec.id}`);
  }
  const { data, error } = await sorgu;
  if (error) throw new Error("Bildirimler okunamadı.", { cause: error });

  const bildirimler = data.slice(0, BILDIRIM_SAYFA_BOYU);
  const son = bildirimler.at(-1);
  return {
    bildirimler,
    sonraki:
      data.length > BILDIRIM_SAYFA_BOYU && son
        ? imlecYaz({ zaman: son.olusturulma, id: son.id })
        : null,
  };
}

export type ListedekiBildirim = Awaited<ReturnType<typeof bildirimListesi>>["bildirimler"][number];

/**
 * Okunmamış bildirim sayısı. `haricYol` verilirse o sayfanın bildirimi sayılmaz:
 * açık sohbete gelen mesaj zaten ekrandadır. Okunamazsa null döner.
 */
export async function okunmamisSayisi(
  istemci: SupabaseClient<Database>,
  kullaniciId: string,
  haricYol?: string,
): Promise<number | null> {
  let sorgu = istemci
    .from("bildirimler")
    .select("id", { count: "exact", head: true })
    .eq("kullanici_id", kullaniciId)
    .eq("okundu", false);
  if (haricYol) sorgu = sorgu.or(`baglanti.is.null,baglanti.neq."${haricYol}"`);
  const { count, error } = await sorgu;
  return error ? null : count;
}
