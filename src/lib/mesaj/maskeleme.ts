/**
 * Anlaşma öncesi mesajlarda telefon ve IBAN gizleme. Saf işlev.
 *
 * Aynı kalıplar veritabanındaki `iletisim_maskele()` işlevinde de vardır: sunucu
 * işlemini atlayıp API'ye doğrudan yazanın numarası da kayıttan önce gizlenir.
 * Biri değişirse öteki de değişir; yetki testi ikisini aynı metinlerle karşılaştırır.
 */

/** En kısa numara 10 karakterdir; gizlenen metin hiçbir zaman uzamaz. */
export const GIZLENDI = "[gizlendi]";

/** Rakamların arasına yazılabilen ayraçlar: boşluklar, nokta, parantez, eğik çizgi, tireler. */
const AYRAC =
  "[ \\t\\n\\r\\f\\v\\u00a0\\u2000-\\u200d\\u202f\\u2060\\u3000\\ufeff().\\/_\\u2010-\\u2015-]";
const A = `${AYRAC}{0,3}`;
const A1 = `${AYRAC}{1,3}`;

const CEP = "5(?:0[1-9]|[1-6][0-9])";
const ALAN = "(?:[234][1-8][2468]|3[78]0|850)";
/** Alan kodu, rakamları ayrı ayrı yazılmış olabilir: "5 3 2", "(0) 53-2". */
const AYRIK_KOD =
  `(?:5${A}(?:0${A}[1-9]|[1-6]${A}[0-9])|[234]${A}[1-8]${A}[2468]|3${A}[78]${A}0|8${A}5${A}0)`;
/** "123 45 67". İlk grup sıfırla başlamaz: "540.000 1200" bir fiyat ve adettir. */
const GRUPLU = `[1-9][0-9]{2}${A}[0-9]{2}${A}[0-9]{2}`;
/** "05.12.2026 500 adet" telefon değildir. */
const TARIH_DEGIL = "(?!0[0-9][.\\/-](?:0?[1-9]|1[0-2])[.\\/-][0-9]{2,4}(?![0-9]))";
const BITTI = "(?![0-9])";

export const IBAN_KALIBI = [
  `[Tt][Rr]:?(?:${A}[0-9]){24}`,
  "(?<![0-9])[0-9]{24}",
  `(?<![0-9])[0-9]{2}(?:${A1}[0-9]{4}){5}${A1}[0-9]{2}`,
]
  .map((kalip) => kalip + BITTI)
  .join("|");

export const TELEFON_KALIBI = [
  // Ülke koduyla: +90, 0090; ardından sıfır da yazılabilir.
  `(?:\\+|(?<![0-9])00)${A}9${A}0${A}(?:0${A})?${AYRIK_KOD}(?:${A}[0-9]){7}`,
  // Sıfırla başlayan.
  `(?<![0-9])\\(?${TARIH_DEGIL}0${A}${AYRIK_KOD}(?:${A}[0-9]){7}`,
  // Artısız ülke kodu.
  `(?<![0-9])90${A}(?:${CEP}|${ALAN})(?:[0-9]{7}|${A}${GRUPLU})`,
  // Sıfırsız cep: bitişik, gruplu ya da rakam rakam.
  `(?<![0-9])(?<![0-9][.,])\\(?${CEP}(?:[0-9]{7}|${A}${GRUPLU})`,
  `(?<![0-9])(?<![0-9][.,])5(?:${A1}[0-9]){9}`,
  // Sıfırsız sabit hat yalnızca gruplu yazılırsa; bitişik on rakam barkod ya da vergi numarası olabilir.
  `(?<![0-9])(?<![0-9][.,])\\(?${ALAN}${A1}${GRUPLU}`,
]
  .map((kalip) => kalip + BITTI)
  .join("|");

export function iletisimMaskele(metin: string): string {
  return metin
    .replace(new RegExp(IBAN_KALIBI, "g"), GIZLENDI)
    .replace(new RegExp(TELEFON_KALIBI, "g"), GIZLENDI);
}

/** Mesajda gizlenmiş bir numara var mı? Yanına kısa açıklama yazmak için. */
export function gizlenmisMi(metin: string): boolean {
  return metin.includes(GIZLENDI);
}
