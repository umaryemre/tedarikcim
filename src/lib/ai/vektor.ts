import "server-only";
import { after } from "next/server";
import { yonetimIstemcisi } from "@/lib/supabase/yonetim";
import { bekleyenleriIsle, veniceVektorlestirici, vektorYaz, type Vektorlestir } from "./vektor-modeli";

/** Arama bu süreden uzun bekletilmez. */
const ARAMA_SURESI = 4_000;
const TAMAMLAMA_SURESI = 40_000;
/** Hata veren servis bekleyen kayıtlar için her istekte yeniden denenmez. */
const YENIDEN_DENEME = 60_000;

let tamamlama: Promise<void> | null = null;
let sonHata = -Infinity;

/** Benzerlik araması kurulu mu? Değilse arama yalnızca sözcüklerle çalışır. */
export const benzerlikAcik = () =>
  process.env.AI_VEKTOR !== "kapali" && Boolean(process.env.VENICE_API_KEY);

const vektorlestirici = (): Vektorlestir => veniceVektorlestirici(process.env.VENICE_API_KEY!);

function gunlugeYaz(is: string, hata: unknown) {
  // Aranan metin günlüğe yazılmaz.
  console.error(`[vektor-${is}]`, hata instanceof Error ? hata.message.slice(0, 200) : "bilinmeyen hata");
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
  if (!benzerlikAcik()) return null;
  const hesap = vektorlestirici()([metin], "aranan")
    .then(([vektor]) => vektorYaz(vektor))
    .catch((hata: unknown) => {
      gunlugeYaz("arama", hata);
      return null;
    });
  return enCok(ARAMA_SURESI, hesap);
}

/** Bekleyen vektörleri hesaplar. Hata fırlatmaz; kalanlar sonraki çağrıda işlenir. */
export function vektorleriTamamla(): Promise<void> {
  if (!benzerlikAcik() || Date.now() - sonHata < YENIDEN_DENEME) return Promise.resolve();
  tamamlama ??= (async () => {
    try {
      await bekleyenleriIsle(yonetimIstemcisi(), vektorlestirici(), { sure: TAMAMLAMA_SURESI });
    } catch (hata) {
      sonHata = Date.now();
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
