import OpenAI from "openai";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../supabase/veritabani";
import { kisiselVeriyiGizle } from "@/lib/ai/metin";

/**
 * Metni vektöre çeviren Venice modeli. Dosyayı hem sunucu (`vektor.ts`) hem `scripts/`
 * altındaki betikler kullanır; bu yüzden `server-only` içermez, anahtar dışarıdan verilir.
 *
 * Model, boyut ya da ön ek değişirse eski vektörler geçersizdir: yeni bir geçişte
 * `arama_kayitlari.vektor` boşaltılır ve `eslesme_esigi()` yeniden ölçülür.
 */
export const VEKTOR_MODELI = "text-embedding-qwen3-8b";
export const VEKTOR_BOYUTU = 768;
const VENICE_ADRESI = "https://api.venice.ai/api/v1";

/** Aranan taraf (talep, arama metni) talimat alır; sunan taraf (firma, ürün) yalın gider. */
const ON_EK = {
  aranan:
    "Instruct: Given a Turkish product request, retrieve the company or product that can supply it\nQuery: ",
  sunan: "",
} as const;
export type Taraf = keyof typeof ON_EK;

/** Aynı uzunlukta vektörler; girdiyle aynı sırada. */
export type Vektorlestir = (metinler: string[], taraf: Taraf) => Promise<number[][]>;

/**
 * Venice'e bağlanan çevirici. Telefon, e-posta, IBAN ve vergi numarası metinden
 * gönderilmeden çıkarılır. `getir` yalnızca testte verilir; `model` ölçüm içindir.
 */
export function veniceVektorlestirici(
  apiKey: string,
  { getir, model = VEKTOR_MODELI }: { getir?: typeof fetch; model?: string } = {},
): Vektorlestir {
  const istemci = new OpenAI({
    apiKey,
    baseURL: VENICE_ADRESI,
    // Ortamdaki OPENAI_* değişkenleri Venice'e gönderilmez.
    organization: null,
    project: null,
    maxRetries: 1,
    timeout: 15_000,
    ...(getir && { fetch: getir }),
  });
  return async (metinler, taraf) => {
    if (metinler.length === 0) return [];
    const { data } = await istemci.embeddings.create({
      model,
      input: metinler.map((metin) => ON_EK[taraf] + kisiselVeriyiGizle(metin)),
      dimensions: VEKTOR_BOYUTU,
      encoding_format: "float",
    });
    const vektorler = data.toSorted((a, b) => a.index - b.index).map(({ embedding }) => embedding);
    const gecerli = (vektor: number[]) => vektor.length === VEKTOR_BOYUTU && vektor.every(Number.isFinite);
    if (vektorler.length !== metinler.length || !vektorler.every(gecerli)) {
      throw new Error("Venice beklenen sayıda ya da boyutta vektör döndürmedi.");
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
  vektorlestir: Vektorlestir,
  { sure, paket = 32 }: { sure: number; paket?: number },
): Promise<number> {
  const bitis = Date.now() + sure;
  let toplam = 0;
  while (Date.now() < bitis) {
    const { data, error } = await istemci.rpc("vektor_bekleyenler", { p_sinir: paket });
    if (error) throw new Error("Bekleyen vektörler okunamadı.", { cause: error });
    if (data.length === 0) break;

    const aranan = data.filter(({ tur }) => tur === "talep" || tur === "parca");
    const sunan = data.filter((kayit) => !aranan.includes(kayit));
    const kayitlar = [];
    for (const [grup, taraf] of [[aranan, "aranan"], [sunan, "sunan"]] as const) {
      if (grup.length === 0) continue;
      const vektorler = await vektorlestir(grup.map(({ metin }) => metin), taraf);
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
