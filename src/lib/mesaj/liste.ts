import type { SupabaseClient } from "@supabase/supabase-js";
import { imlecYaz, type Imlec } from "@/lib/dogrulama/kurallar";
import type { Database } from "@/lib/supabase/veritabani";

export const SOHBET_SAYFA_BOYU = 20;
export const MESAJ_SAYFA_BOYU = 50;

const MESAJ_SUTUNLARI = "id, gonderen_id, icerik, olusturulma";

export type ListedekiMesaj = Pick<
  Database["public"]["Tables"]["mesajlar"]["Row"],
  "id" | "gonderen_id" | "icerik" | "olusturulma"
>;

/** Kullanıcının mesaj yazılmış sohbetleri; son yazışılan önde. */
export async function sohbetListesi(
  istemci: SupabaseClient<Database>,
  { kullaniciId, imlec }: { kullaniciId: string; imlec: Imlec | null },
) {
  let sorgu = istemci
    .from("sohbetler")
    .select(
      `id, baslik, parca_ad, anlasma_id, alici_id, alici_ad, saglayici_ad, son_mesaj_zamani,
       son:mesajlar(gonderen_id, icerik), okunmamis:mesajlar(count)`,
    )
    // Yönetici bütün sohbetleri okuyabilir; liste yine yalnızca kendisininkidir.
    .or(`alici_id.eq.${kullaniciId},saglayici_id.eq.${kullaniciId}`)
    .not("son_mesaj_zamani", "is", null)
    .order("olusturulma", { referencedTable: "son", ascending: false })
    .order("id", { referencedTable: "son", ascending: false })
    .limit(1, { referencedTable: "son" })
    .eq("okunmamis.okundu", false)
    .neq("okunmamis.gonderen_id", kullaniciId)
    .order("son_mesaj_zamani", { ascending: false })
    .order("id", { ascending: false })
    .limit(SOHBET_SAYFA_BOYU + 1);
  if (imlec) {
    sorgu = sorgu
      .lte("son_mesaj_zamani", imlec.zaman)
      .or(`son_mesaj_zamani.lt."${imlec.zaman}",id.lt.${imlec.id}`);
  }
  const { data, error } = await sorgu;
  if (error) throw new Error("Sohbetler okunamadı.", { cause: error });

  const sohbetler = data.slice(0, SOHBET_SAYFA_BOYU).map(({ son, okunmamis, ...sohbet }) => ({
    ...sohbet,
    son: son.at(0) ?? null,
    okunmamis: okunmamis.at(0)?.count ?? 0,
  }));
  const sonuncu = sohbetler.at(-1);
  return {
    sohbetler,
    sonraki:
      data.length > SOHBET_SAYFA_BOYU && sonuncu?.son_mesaj_zamani
        ? imlecYaz({ zaman: sonuncu.son_mesaj_zamani, id: sonuncu.id })
        : null,
  };
}

export type ListedekiSohbet = Awaited<ReturnType<typeof sohbetListesi>>["sohbetler"][number];

/** Sohbetin mesajları sondan başa okunur, ekrana eskiden yeniye verilir. */
export async function mesajSayfasi(
  istemci: SupabaseClient<Database>,
  { sohbetId, imlec }: { sohbetId: string; imlec: Imlec | null },
) {
  let sorgu = istemci
    .from("mesajlar")
    .select(MESAJ_SUTUNLARI)
    .eq("sohbet_id", sohbetId)
    .order("olusturulma", { ascending: false })
    .order("id", { ascending: false })
    .limit(MESAJ_SAYFA_BOYU + 1);
  if (imlec) {
    sorgu = sorgu
      .lte("olusturulma", imlec.zaman)
      .or(`olusturulma.lt."${imlec.zaman}",id.lt.${imlec.id}`);
  }
  const { data, error } = await sorgu;
  if (error) throw new Error("Mesajlar okunamadı.", { cause: error });

  const mesajlar: ListedekiMesaj[] = data.slice(0, MESAJ_SAYFA_BOYU);
  const son = mesajlar.at(-1);
  return {
    mesajlar: mesajlar.reverse(),
    sonraki:
      data.length > MESAJ_SAYFA_BOYU && son
        ? imlecYaz({ zaman: son.olusturulma, id: son.id })
        : null,
  };
}
