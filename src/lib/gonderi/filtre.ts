import { z } from "zod";

/** Akışın adres çubuğunda tutulan filtreleri. Boş alan filtre yok demektir. */
export type AkisFiltresi = {
  ara: string;
  tur: "" | "uretim_talebi" | "toptan_alim" | "stok_ilani";
  /** Kategorinin kısa adı (slug). */
  kategori: string;
  /** Yalnızca doğrulanmış firmaların ilanları. */
  dogrulanmis: boolean;
};

export const BOS_FILTRE: AkisFiltresi = { ara: "", tur: "", kategori: "", dogrulanmis: false };
export const EN_UZUN_ARAMA = 100;

/** Görünmeyen karakterleri ve fazla boşluğu atar; harf ya da rakam yoksa boş döner. */
export function metniSadelestir(deger: string, enUzun: number): string {
  const metin = deger
    .slice(0, enUzun)
    .replace(/[\p{Cc}\p{Cs}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return /[\p{L}\p{N}]/u.test(metin) ? metin : "";
}

export const aramaMetni = (deger: string) => metniSadelestir(deger, EN_UZUN_ARAMA);

// Bağlantı elle bozulmuş olabilir: geçersiz değer hata vermez, yok sayılır.
const filtreSemasi = z.object({
  ara: z.string().transform(aramaMetni).catch(""),
  tur: z.enum(["uretim_talebi", "toptan_alim", "stok_ilani"]).or(z.literal("")).catch(""),
  kategori: z
    .string()
    .max(80)
    .regex(/^[a-z0-9-]*$/)
    .catch(""),
  dogrulanmis: z
    .literal("1")
    .transform(() => true)
    .catch(false),
});

export function filtreOku(parametreler: Record<string, unknown>): AkisFiltresi {
  return filtreSemasi.parse(parametreler);
}

/** Filtrenin paylaşılabilir adresi; boş filtreler adrese yazılmaz. */
export function filtreAdresi(filtre: AkisFiltresi, imlec?: string | null): string {
  const degerler = new URLSearchParams();
  if (filtre.ara) degerler.set("ara", filtre.ara);
  if (filtre.tur) degerler.set("tur", filtre.tur);
  if (filtre.kategori) degerler.set("kategori", filtre.kategori);
  if (filtre.dogrulanmis) degerler.set("dogrulanmis", "1");
  if (imlec) degerler.set("imlec", imlec);
  const sorgu = degerler.toString();
  return sorgu ? `/akis?${sorgu}` : "/akis";
}
