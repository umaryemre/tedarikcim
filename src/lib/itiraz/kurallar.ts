import type { Database } from "@/lib/supabase/veritabani";
import type { AnlasmaDurumu } from "@/lib/anlasma/kurallar";

type Turler = Database["public"]["Enums"];
export type ItirazNedeni = Turler["itiraz_nedeni"];
export type ItirazSonucu = Turler["itiraz_sonucu"];
export type ItirazDurumu = Turler["itiraz_durumu"];

export const NEDENLER = [
  "kapora",
  "gecikme",
  "kalite",
  "eksik_teslim",
  "iletisim",
  "diger",
] as const satisfies readonly ItirazNedeni[];

export const SONUCLAR = ["surdur", "iptal", "tamamlandi"] as const satisfies readonly ItirazSonucu[];

/** Karşı taraf yalnızca açık itirazı, bir kez yanıtlar. */
export function yanitlayabilirMi(
  itiraz: { acan_id: string; durum: ItirazDurumu },
  kullaniciId: string,
): boolean {
  return itiraz.durum === "acik" && itiraz.acan_id !== kullaniciId;
}

/** Yönetici, tarafı olmadığı ve henüz karara bağlanmamış itiraza karar verir. */
export function kararVerebilirMi(
  itiraz: { durum: ItirazDurumu },
  taraflar: { alici_id: string; saglayici_id: string },
  yoneticiId: string,
): boolean {
  return (
    itiraz.durum !== "karara_baglandi" &&
    taraflar.alici_id !== yoneticiId &&
    taraflar.saglayici_id !== yoneticiId
  );
}

/** Kararın siparişi getirdiği durum; `onceki`, itirazdan önceki adımdır. */
export function kararDurumu(sonuc: ItirazSonucu, onceki: AnlasmaDurumu): AnlasmaDurumu {
  return sonuc === "surdur" ? onceki : sonuc;
}
