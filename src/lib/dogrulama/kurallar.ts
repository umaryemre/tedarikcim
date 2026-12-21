/**
 * Vergi numarası biçim ve sağlama basamağı kontrolü.
 * 10 hane: vergi kimlik numarası (şirketler). 11 hane: T.C. kimlik numarası
 * (şahıs işletmeleri). Veritabanındaki `vergi_no_gecerli` ile aynı kuraldır.
 */
export function vergiNoGecerli(no: string): boolean {
  if (!/^\d{10,11}$/.test(no)) return false;
  const r = Array.from(no, Number);
  return r.length === 10 ? vknGecerli(r) : tcknGecerli(r);
}

function vknGecerli(r: number[]): boolean {
  let toplam = 0;
  for (let i = 0; i < 9; i++) {
    const ara = (r[i] + 9 - i) % 10;
    toplam += ara === 9 ? 9 : (ara * 2 ** (9 - i)) % 9;
  }
  return (10 - (toplam % 10)) % 10 === r[9];
}

function tcknGecerli(r: number[]): boolean {
  if (r[0] === 0) return false;
  const tekler = r[0] + r[2] + r[4] + r[6] + r[8];
  const ciftler = r[1] + r[3] + r[5] + r[7];
  const onuncu = (((tekler * 7 - ciftler) % 10) + 10) % 10;
  const onBirinci = (tekler + ciftler + r[9]) % 10;
  return onuncu === r[9] && onBirinci === r[10];
}

export const EN_BUYUK_DOSYA = 5 * 1024 * 1024;

export type DosyaTuru = { uzanti: "pdf" | "jpg" | "png"; mime: string };

/** Dosya türünü adına ya da bildirilen türüne değil, ilk baytlarına bakarak bulur. */
export function dosyaTuruBul(baytlar: Uint8Array): DosyaTuru | null {
  const basliyor = (...imza: number[]) => imza.every((bayt, i) => baytlar[i] === bayt);
  if (basliyor(0x25, 0x50, 0x44, 0x46, 0x2d)) return { uzanti: "pdf", mime: "application/pdf" };
  if (basliyor(0xff, 0xd8, 0xff)) return { uzanti: "jpg", mime: "image/jpeg" };
  if (basliyor(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) {
    return { uzanti: "png", mime: "image/png" };
  }
  return null;
}

export type Imlec = { zaman: string; id: string };

const IMLEC = /^(\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:\d{2}))_([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

/** Sayfalama imleci: son satırın zamanı ve kimliği. */
export function imlecYaz({ zaman, id }: Imlec): string {
  return `${zaman}_${id}`;
}

export function imlecOku(deger: unknown): Imlec | null {
  const eslesme = typeof deger === "string" ? IMLEC.exec(deger) : null;
  return eslesme && !Number.isNaN(Date.parse(eslesme[1])) ? { zaman: eslesme[1], id: eslesme[2] } : null;
}
