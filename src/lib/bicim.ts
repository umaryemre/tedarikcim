const SAYI = new Intl.NumberFormat("tr-TR");
const TUTAR = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const PUAN = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const TARIH = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: "Europe/Istanbul" });

const ZAMAN = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

// İsveç biçimi YYYY-AA-GG üretir.
const GUN = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeZone: "Europe/Istanbul" });

/** "14 Aralık 2026" */
export function tarihYaz(deger: string): string {
  return TARIH.format(new Date(deger));
}

/** "14 Aralık 2026 15:30" */
export function zamanYaz(deger: string): string {
  return ZAMAN.format(new Date(deger));
}

/** "12.500" */
export function sayiYaz(deger: number): string {
  return SAYI.format(deger);
}

/** Puan ortalaması, tek basamakla: "4,3" */
export function puanYaz(deger: number): string {
  return PUAN.format(deger);
}

/** Kuruşu form alanına yazılacak biçime çevirir: "1.250,00" */
export function tutarYaz(kurus: number): string {
  return TUTAR.format(kurus / 100);
}

/** "1.250,00 ₺" (tutar ile simge satır sonunda ayrılmaz) */
export function paraYaz(kurus: number): string {
  return `${tutarYaz(kurus)}\u00a0₺`;
}

/** Verilen anın Türkiye takvimindeki günü: "2026-12-14" */
export function gunYaz(an: Date): string {
  return GUN.format(an);
}
