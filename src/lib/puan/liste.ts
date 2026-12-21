import type { SupabaseClient } from "@supabase/supabase-js";
import { imlecYaz, type Imlec } from "@/lib/dogrulama/kurallar";
import type { Database } from "@/lib/supabase/veritabani";

export const YORUM_SAYFA_BOYU = 10;

/** Firmanın aldığı, açılmış puanlar; yeniden eskiye. Gizli puanı RLS de vermez. */
export async function puanListesi(
  istemci: SupabaseClient<Database>,
  { sahipId, imlec }: { sahipId: string; imlec: Imlec | null },
) {
  let sorgu = istemci
    .from("puanlar")
    .select(
      "id, puanlayan_sifati, puan, kalite, zamaninda_teslim, iletisim, odeme, yorum, olusturulma",
    )
    .eq("puanlanan_id", sahipId)
    .eq("acik", true)
    .order("olusturulma", { ascending: false })
    .order("id", { ascending: false })
    .limit(YORUM_SAYFA_BOYU + 1);
  if (imlec) {
    sorgu = sorgu
      .lte("olusturulma", imlec.zaman)
      .or(`olusturulma.lt."${imlec.zaman}",id.lt.${imlec.id}`);
  }
  const { data, error } = await sorgu;
  if (error) throw new Error("Puanlar okunamadı.", { cause: error });

  const puanlar = data.slice(0, YORUM_SAYFA_BOYU);
  const son = puanlar.at(-1);
  return {
    puanlar,
    sonraki:
      data.length > YORUM_SAYFA_BOYU && son
        ? imlecYaz({ zaman: son.olusturulma, id: son.id })
        : null,
  };
}

export type ListedekiPuan = Awaited<ReturnType<typeof puanListesi>>["puanlar"][number];
