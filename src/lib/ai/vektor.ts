import "server-only";
import { unstable_cache } from "next/cache";
import { after } from "next/server";
import { yonetimIstemcisi } from "@/lib/supabase/yonetim";
import { kisiselVeriyiGizle } from "./metin";
import {
  bekleyenleriIsle,
  VEKTOR_BOYUTU,
  VEKTOR_MODELI,
  veniceVektorlestirici,
  vektorYaz,
  type Vektorlestir,
} from "./vektor-modeli";

/** Arama bu süreden uzun bekletilmez. Venice yoğunken yanıtı 5-6 saniye sürebiliyor. */
const ARAMA_SURESI = 10_000;
/** Aynı metnin vektörü değişmez; bu süre boyunca yeniden sorulmaz (saniye). */
const SAKLAMA_SURESI = 30 * 24 * 60 * 60;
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
 * Aranan metnin vektörü saklanır; hata saklanmaz. Kalıcı olması için "use cache" değil
 * `unstable_cache` kullanılır: ilki sunucusuz ortamda örneğin belleğinde kalır.
 */
const saklananVektor = unstable_cache(
  async (metin: string) => vektorYaz((await vektorlestirici()([metin], "aranan"))[0]),
  ["arama-vektoru", VEKTOR_MODELI, String(VEKTOR_BOYUTU)],
  { revalidate: SAKLAMA_SURESI },
);

/**
 * Arama metninin vektörü. Servis kapalıysa, hata verirse ya da gecikirse null
 * döner; arama o zaman yalnızca sözcüklerle sürer. Geciken hesap arkada bitirilip
 * saklanır; aynı arama yinelenince hazırdır.
 */
export async function aramaVektoru(metin: string): Promise<string | null> {
  if (!benzerlikAcik()) return null;
  // Kişisel veri saklama anahtarına da girmez.
  const hesap = saklananVektor(kisiselVeriyiGizle(metin)).catch((hata: unknown) => {
    gunlugeYaz("arama", hata);
    return null;
  });
  after(() => hesap);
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
