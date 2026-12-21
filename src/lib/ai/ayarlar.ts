import "server-only";
import { claudeSaglayicisi } from "./claude";
import { sahteSaglayici } from "./sahte";
import type { Saglayici } from "./saglayici";

const VARSAYILAN_KOTA = 20;

/** Kullanılacak sağlayıcı; anahtar yoksa null döner ve özellik kapalıdır. */
export function saglayici(): Saglayici | null {
  if (process.env.AI_SAGLAYICI === "sahte" && process.env.NODE_ENV !== "production") {
    return sahteSaglayici();
  }
  const anahtar = process.env.ANTHROPIC_API_KEY;
  return anahtar ? claudeSaglayicisi(anahtar) : null;
}

export function modelAdi(islem: "talep" | "parca"): string {
  return islem === "talep"
    ? process.env.AI_TALEP_MODELI || "claude-haiku-5-5"
    : process.env.AI_PARCA_MODELI || "claude-sonnet-5-5";
}

/** Kullanıcı başına günlük öneri hakkı. */
export function gunlukKota(): number {
  const deger = Number(process.env.AI_GUNLUK_KOTA || VARSAYILAN_KOTA);
  return Number.isInteger(deger) && deger >= 0 ? deger : VARSAYILAN_KOTA;
}
