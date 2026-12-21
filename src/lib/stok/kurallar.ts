/** Kademe yalnızca başladığı adedi taşır; bir sonraki kademeye kadar geçerlidir. */
export type Kademe = { en_az_adet: number; birim_fiyat_kurus: number };

export const EN_COK_KADEME = 10;
export const EN_COK_STOK = 10_000_000;
/** 1.000.000,00 ₺ */
export const EN_YUKSEK_FIYAT = 100_000_000;
export const BIRIMLER = [
  "adet",
  "çift",
  "takım",
  "paket",
  "koli",
  "palet",
  "top",
  "rulo",
  "kg",
  "ton",
  "litre",
  "metre",
  "m²",
] as const;

const sirala = (kademeler: readonly Kademe[]) =>
  kademeler.toSorted((a, b) => a.en_az_adet - b.en_az_adet);

/** Ürünün en az sipariş adedi: ilk kademenin başladığı adet. Fiyatı yoksa null. */
export function enAzSiparis(kademeler: readonly Kademe[]): number | null {
  return sirala(kademeler)[0]?.en_az_adet ?? null;
}

/** Kademeleri adet aralıklarına çevirir; son aralığın üst sınırı yoktur (null). */
export function kademeAraliklari(kademeler: readonly Kademe[]) {
  return sirala(kademeler).map((kademe, sira, sirali) => ({
    enAz: kademe.en_az_adet,
    enCok: sira + 1 < sirali.length ? sirali[sira + 1].en_az_adet - 1 : null,
    birimFiyatKurus: kademe.birim_fiyat_kurus,
  }));
}

/**
 * Verilen adette geçerli birim fiyat (kuruş). Adet tam sayı değilse ya da en az
 * sipariş adedinin altındaysa null döner.
 */
export function gecerliBirimFiyat(kademeler: readonly Kademe[], adet: number): number | null {
  if (!Number.isInteger(adet)) return null;
  return sirala(kademeler).findLast(({ en_az_adet }) => en_az_adet <= adet)?.birim_fiyat_kurus ?? null;
}

export type KademeHatasi = { sira: number; alan: "adet" | "fiyat"; ileti: string };

/** Formdaki sırayla denetler: adet her satırda artar, fiyat artamaz. */
export function kademeHatalari(kademeler: readonly Kademe[]): KademeHatasi[] {
  const hatalar: KademeHatasi[] = [];
  for (let sira = 1; sira < kademeler.length; sira += 1) {
    const onceki = kademeler[sira - 1];
    const simdiki = kademeler[sira];
    if (simdiki.en_az_adet <= onceki.en_az_adet) {
      hatalar.push({ sira, alan: "adet", ileti: "Bu adet, önceki kademenin adedinden büyük olmalı." });
    }
    if (simdiki.birim_fiyat_kurus > onceki.birim_fiyat_kurus) {
      hatalar.push({ sira, alan: "fiyat", ileti: "Adet arttıkça fiyat artamaz. Önceki kademeyi aşmayın." });
    }
  }
  return hatalar;
}
