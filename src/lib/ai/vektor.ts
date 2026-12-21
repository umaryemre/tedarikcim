import "server-only";
import { after } from "next/server";
import { yonetimIstemcisi } from "@/lib/supabase/yonetim";
import { bekleyenleriIsle, modeliYukle, vektorYaz, type Vektorlestir } from "./vektor-modeli";

/** Arama bu süreden uzun bekletilmez; model yüklenmeyi arkada sürdürür. */
const ARAMA_SURESI = 4_000;
const TAMAMLAMA_SURESI = 40_000;
/** Yüklenemeyen model her istekte yeniden denenmez. */
const YENIDEN_DENEME = 60_000;

let model: Promise<Vektorlestir> | null = null;
let tamamlama: Promise<void> | null = null;

const kapali = () => process.env.AI_VEKTOR === "kapali";

function gunlugeYaz(is: string, hata: unknown) {
  // Aranan metin günlüğe yazılmaz.
  console.error(`[vektor-${is}]`, hata instanceof Error ? hata.message.slice(0, 200) : "bilinmeyen hata");
}

function modeliAl(): Promise<Vektorlestir> {
  if (!model) {
    model = modeliYukle(process.env.AI_MODEL_KLASORU || ".modeller");
    model.catch(() => setTimeout(() => (model = null), YENIDEN_DENEME).unref());
  }
  return model;
}

/** Süre dolarsa null döner; iş arkada sürer. */
export async function enCok<T>(sure: number, is: Promise<T>): Promise<T | null> {
  let sayac: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      is,
      new Promise<null>((tamam) => {
        sayac = setTimeout(() => tamam(null), sure);
      }),
    ]);
  } finally {
    clearTimeout(sayac);
  }
}

/**
 * Arama metninin vektörü. Servis kapalıysa, hata verirse ya da gecikirse null
 * döner; arama o zaman yalnızca sözcüklerle sürer.
 */
export async function aramaVektoru(metin: string): Promise<string | null> {
  if (kapali()) return null;
  const hesap = modeliAl()
    .then((vektorlestir) => vektorlestir([metin], "aranan"))
    .then(([vektor]) => vektorYaz(vektor))
    .catch((hata: unknown) => {
      gunlugeYaz("arama", hata);
      return null;
    });
  return enCok(ARAMA_SURESI, hesap);
}

/** Bekleyen vektörleri hesaplar. Hata fırlatmaz; kalanlar sonraki çağrıda işlenir. */
export function vektorleriTamamla(): Promise<void> {
  if (kapali()) return Promise.resolve();
  tamamlama ??= (async () => {
    try {
      await bekleyenleriIsle(yonetimIstemcisi(), modeliAl, { sure: TAMAMLAMA_SURESI });
    } catch (hata) {
      gunlugeYaz("tamamla", hata);
    } finally {
      tamamlama = null;
    }
  })();
  return tamamlama;
}

/** Kaydı yazan işlem bunu çağırır: vektör, yanıt gönderildikten sonra hesaplanır. */
export function vektorleriSonraTamamla(): void {
  after(vektorleriTamamla);
}
