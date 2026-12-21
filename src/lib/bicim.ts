const TARIH = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: "Europe/Istanbul" });

/** "14 Aralık 2026" */
export function tarihYaz(deger: string): string {
  return TARIH.format(new Date(deger));
}
