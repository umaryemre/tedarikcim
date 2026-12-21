import type { Database } from "@/lib/supabase/veritabani";

type Turler = Database["public"]["Enums"];
export type GonderiTuru = Turler["gonderi_turu"];
export type GonderiDurumu = Turler["gonderi_durumu"];

export const EN_COK_GORSEL = 5;
export const EN_COK_PARCA = 20;
/** Bir istekte gönderilen görsellerin toplamı; `next.config.ts` sınırının altındadır. */
export const EN_BUYUK_GORSEL_TOPLAMI = 5 * 1024 * 1024;
export const GORSEL_TURLERI = ["image/jpeg", "image/png"];
/** Küçültülen görselin uzun kenarı (piksel). */
export const GORSEL_UZUN_KENAR = 1600;

/** Rollerin açabileceği ilan türleri. Veritabanındaki RLS kuralıyla aynıdır. */
export function acilabilirTurler(roller: readonly Turler["rol"][]): GonderiTuru[] {
  const turler: GonderiTuru[] = [];
  if (roller.includes("alici")) turler.push("uretim_talebi", "toptan_alim");
  if (roller.includes("toptanci")) turler.push("stok_ilani");
  return turler;
}

/** Genişlik ve yüksekliği, oranı bozmadan uzun kenar sınırına indirir; büyütmez. */
export function sigdir(en: number, boy: number, sinir = GORSEL_UZUN_KENAR) {
  const oran = Math.min(1, sinir / Math.max(en, boy));
  return { en: Math.max(1, Math.round(en * oran)), boy: Math.max(1, Math.round(boy * oran)) };
}
