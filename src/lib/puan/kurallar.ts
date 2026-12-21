import type { Database } from "@/lib/supabase/veritabani";
import type { Taraf } from "@/lib/anlasma/kurallar";

export const EN_COK_YORUM = 1000;

/** Sipariş tamamlandıktan sonra puan verme süresi; `puan_suresini_yaz()` ile aynıdır. */
export const PUAN_SURESI_GUN = 14;

export const OLCUTLER = ["kalite", "zamaninda_teslim", "odeme", "iletisim"] as const;
export type Olcut = (typeof OLCUTLER)[number];

export const OLCUT_ETIKETI: Record<Olcut, string> = {
  kalite: "Kalite",
  zamaninda_teslim: "Zamanında teslim",
  odeme: "Ödeme",
  iletisim: "İletişim",
};

/** Puanı veren tarafa göre ölçütler: alıcı firmayı, firma alıcıyı değerlendirir. */
export const TARAF_OLCUTLERI = {
  alici: ["kalite", "zamaninda_teslim", "iletisim"],
  saglayici: ["odeme", "iletisim"],
} as const satisfies Record<Taraf, readonly Olcut[]>;

const yuvarla = (deger: number) => Math.round((deger + Number.EPSILON) * 100) / 100;

/** İki basamağa yuvarlanmış ortalama; değer yoksa null. */
export function ortalama(degerler: readonly number[]): number | null {
  if (degerler.length === 0) return null;
  return yuvarla(degerler.reduce((toplam, deger) => toplam + deger, 0) / degerler.length);
}

export type VerilenPuan = { puan: number } & Partial<Record<Olcut, number | null>>;

/**
 * Firmada saklanan ortalamalar. Asıl hesabı veritabanındaki
 * `firma_istatistigini_yenile()` yapar; yetki testi ikisini karşılaştırır.
 */
export function firmaOrtalamalari(puanlar: readonly VerilenPuan[]) {
  const olcut = (ad: Olcut) =>
    ortalama(puanlar.flatMap((puan) => (typeof puan[ad] === "number" ? [puan[ad]] : [])));
  return {
    puan_sayisi: puanlar.length,
    puan_ortalamasi: ortalama(puanlar.map(({ puan }) => puan)) ?? 0,
    kalite_ortalamasi: olcut("kalite"),
    teslim_ortalamasi: olcut("zamaninda_teslim"),
    iletisim_ortalamasi: olcut("iletisim"),
    odeme_ortalamasi: olcut("odeme"),
  };
}

export type PuanDurumu = "kapali" | "verilebilir" | "suresi_doldu" | "verildi";

/** Tarafın puan verip veremeyeceği; asıl denetim `puani_hazirla()` tetikleyicisindedir. */
export function puanDurumu({
  durum,
  puanBitis,
  verildi,
  simdi,
}: {
  durum: Database["public"]["Enums"]["anlasma_durumu"];
  puanBitis: string | null;
  verildi: boolean;
  simdi: Date;
}): PuanDurumu {
  if (durum !== "tamamlandi" || !puanBitis) return "kapali";
  if (verildi) return "verildi";
  return new Date(puanBitis) <= simdi ? "suresi_doldu" : "verilebilir";
}
