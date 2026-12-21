const SAYI = new Intl.NumberFormat("tr-TR");
const TARIH = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: "Europe/Istanbul" });

// İsveç biçimi YYYY-AA-GG üretir.
const GUN = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeZone: "Europe/Istanbul" });

/** "14 Aralık 2026" */
export function tarihYaz(deger: string): string {
  return TARIH.format(new Date(deger));
}

/** "12.500" */
export function sayiYaz(deger: number): string {
  return SAYI.format(deger);
}

/** Verilen anın Türkiye takvimindeki günü: "2026-12-14" */
export function gunYaz(an: Date): string {
  return GUN.format(an);
}
