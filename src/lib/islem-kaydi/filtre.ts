import { z } from "zod";
import { aramaMetni } from "@/lib/gonderi/filtre";
import { EYLEMLER, type Eylem } from "./metin";

/** İşlem kaydının adres çubuğundaki filtresi. Boş alan filtre yok demektir. */
export type KayitFiltresi = {
  /** İşlemi yapanın adı ya da firması. */
  kisi: string;
  eylem: "" | Eylem;
  /** Türkiye takvimine göre gün: "2026-12-14". İki uç da dahildir. */
  baslangic: string;
  bitis: string;
};

const gun = z.iso.date().or(z.literal("")).catch("");

// Bağlantı elle bozulmuş olabilir: geçersiz değer hata vermez, yok sayılır.
const filtreSemasi = z.object({
  kisi: z.string().transform(aramaMetni).catch(""),
  eylem: z.enum(EYLEMLER).or(z.literal("")).catch(""),
  baslangic: gun,
  bitis: gun,
});

export function kayitFiltresiOku(parametreler: Record<string, unknown>): KayitFiltresi {
  return filtreSemasi.parse(parametreler);
}

export function kayitAdresi(filtre: KayitFiltresi, imlec?: string | null): string {
  const sorgu = new URLSearchParams();
  for (const [ad, deger] of Object.entries({ ...filtre, imlec })) {
    if (deger) sorgu.set(ad, deger);
  }
  return `/yonetim/islem-kaydi${sorgu.size > 0 ? `?${sorgu}` : ""}`;
}

/** Günlerin sorgudaki anları: başlangıç dahil, bitişin ertesi günü hariç. Türkiye hep UTC+3'tür. */
export function gunSinirlari({ baslangic, bitis }: Pick<KayitFiltresi, "baslangic" | "bitis">) {
  const an = (deger: string) => new Date(`${deger}T00:00:00+03:00`);
  const son = bitis ? an(bitis) : null;
  son?.setUTCDate(son.getUTCDate() + 1);
  return { ilk: baslangic ? an(baslangic).toISOString() : null, son: son?.toISOString() ?? null };
}
