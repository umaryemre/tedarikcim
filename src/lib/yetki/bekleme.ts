import type { Sonuc } from "@/lib/form/sonuc";

/** Bekleme süresi, yukarı yuvarlanır: "45 saniye", "12 dakika", "1 saat". */
export function sureYaz(saniye: number): string {
  if (saniye <= 60) return `${Math.max(1, Math.ceil(saniye))} saniye`;
  const dakika = Math.ceil(saniye / 60);
  if (dakika < 60) return `${dakika} dakika`;
  const saat = Math.floor(dakika / 60);
  return dakika % 60 === 0 ? `${saat} saat` : `${saat} saat ${dakika % 60} dakika`;
}

/** Hız sınırına takılan kullanıcının gördüğü sonuç. Süre bilinmiyorsa kısa süre söylenir. */
export function cokDeneme(saniye?: number): Sonuc<never> & { tamam: false } {
  const ne = saniye && saniye > 0 ? `${sureYaz(saniye)} sonra` : "Birkaç dakika sonra";
  return { tamam: false, hata: `Çok fazla deneme yapıldı. ${ne} yeniden deneyin.` };
}

/** Veritabanındaki sınıra takılan yazmanın sonucu; kalan saniye hatanın ayrıntısındadır. */
export function yazmaSiniri(hata: { code?: string; details?: string | null }) {
  return hata.code === "PT429" ? cokDeneme(Number(hata.details) || undefined) : null;
}
