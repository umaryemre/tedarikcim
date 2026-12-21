import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../supabase/veritabani";

/**
 * Metni vektöre çeviren yerel model. Metin dışarıya gönderilmez, anahtar istemez.
 * Dosyayı hem sunucu (`vektor.ts`) hem `scripts/` altındaki betikler kullanır; bu
 * yüzden `@/` kısayolu ve `server-only` içermez.
 *
 * Model, sürüm, `dtype` ya da ön ek değişirse eski vektörler geçersizdir: yeni bir
 * geçişte `arama_kayitlari.vektor` boşaltılır ve `eslesme_esigi()` yeniden ölçülür.
 */
export const VEKTOR_MODELI = "onnx-community/embeddinggemma-300m-ONNX";
const SURUM = "5090578d9565bb06545b4552f76e6bc2c93e4a66";
export const VEKTOR_BOYUTU = 768;

/** Aranan taraf (talep, arama metni) ile sunan taraf (firma, ürün) ayrı ön ek alır. */
const ON_EK = { aranan: "task: search result | query: ", sunan: "title: none | text: " } as const;
export type Taraf = keyof typeof ON_EK;

/** Aynı uzunlukta vektörler; girdiyle aynı sırada. */
export type Vektorlestir = (metinler: string[], taraf: Taraf) => Promise<number[][]>;

/** Modeli yükler; ilk çalıştırmada yaklaşık 215 MB indirir ve klasörde saklar. */
export async function modeliYukle(klasor: string): Promise<Vektorlestir> {
  const { AutoModel, AutoTokenizer, env } = await import("@huggingface/transformers");
  env.cacheDir = klasor;
  const [cozumleyici, model] = await Promise.all([
    AutoTokenizer.from_pretrained(VEKTOR_MODELI, { revision: SURUM }),
    AutoModel.from_pretrained(VEKTOR_MODELI, { revision: SURUM, dtype: "q4" }),
  ]);
  return async (metinler, taraf) => {
    // Tek tek hesaplanır: toplu hesapta kısa metne eklenen dolgu, aynı metnin
    // vektörünü yanındaki metinlere göre değiştirir.
    const vektorler: number[][] = [];
    for (const metin of metinler) {
      const girdi = await cozumleyici(ON_EK[taraf] + metin, { truncation: true, max_length: 512 });
      const { sentence_embedding } = await model(girdi);
      vektorler.push((sentence_embedding.tolist() as number[][])[0]);
    }
    return vektorler;
  };
}

/** pgvector'un metin biçimi. */
export const vektorYaz = (vektor: number[]) => JSON.stringify(vektor);

/**
 * Vektörü olmayan kayıtları hesaplayıp yazar; süre dolunca kalanı bırakır. Yazılan
 * kayıt sayısını döner. İstemci `service_role` yetkisiyle açılmış olmalıdır.
 */
export async function bekleyenleriIsle(
  istemci: SupabaseClient<Database>,
  modeliAl: () => Promise<Vektorlestir>,
  { sure, paket = 32 }: { sure: number; paket?: number },
): Promise<number> {
  const bitis = Date.now() + sure;
  let islev: Vektorlestir | undefined;
  let toplam = 0;
  while (Date.now() < bitis) {
    const { data, error } = await istemci.rpc("vektor_bekleyenler", { p_sinir: paket });
    if (error) throw new Error("Bekleyen vektörler okunamadı.", { cause: error });
    if (data.length === 0) break;
    // Model yalnızca hesaplanacak kayıt varsa yüklenir.
    islev ??= await modeliAl();

    const aranan = data.filter(({ tur }) => tur === "talep" || tur === "parca");
    const sunan = data.filter((kayit) => !aranan.includes(kayit));
    const kayitlar = [];
    for (const [grup, taraf] of [[aranan, "aranan"], [sunan, "sunan"]] as const) {
      if (grup.length === 0) continue;
      const vektorler = await islev(grup.map(({ metin }) => metin), taraf);
      kayitlar.push(...grup.map(({ id, metin }, i) => ({ id, metin, vektor: vektorYaz(vektorler[i]) })));
    }
    const { data: yazilan, error: yazmaHatasi } = await istemci.rpc("vektorleri_yaz", {
      p_kayitlar: kayitlar,
    });
    if (yazmaHatasi) throw new Error("Vektörler yazılamadı.", { cause: yazmaHatasi });
    toplam += yazilan;
    // Hiçbiri yazılamadıysa (metinler bu sırada değişti) döngü boşa dönmesin.
    if (yazilan === 0) break;
  }
  return toplam;
}
