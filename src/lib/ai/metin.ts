import { vergiNoGecerli } from "@/lib/dogrulama/kurallar";
import { GIZLENDI, iletisimMaskele } from "@/lib/mesaj/maskeleme";

/** Modele giden ve modelden gelen metnin saf işlevleri. */

const EPOSTA = /[\p{L}\d._%+-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)+/gu;
const ETIKETLI_VERGI_NO =
  /((?:vergi|v\.?\s?k\.?\s?n|t\.?\s?c)[^\d\n]{0,25})\d(?:[ .-]?\d){9,10}(?!\d)/giu;

/** Telefon, IBAN, vergi/kimlik numarası ve e-posta modele gönderilmeden gizlenir. */
export function kisiselVeriyiGizle(metin: string): string {
  return iletisimMaskele(
    metin
      .replace(EPOSTA, GIZLENDI)
      .replace(ETIKETLI_VERGI_NO, `$1${GIZLENDI}`)
      .replace(/(?<!\d)\d{10,11}(?!\d)/g, (no) => (vergiNoGecerli(no) ? GIZLENDI : no)),
  );
}

/**
 * Kullanıcı metnini veri alanına koyar. `<` değiştirildiği için metin, alanı
 * kapatıp talimat gibi görünen bir bölüm açamaz.
 */
export function veriAlani(ad: string, metin: string): string {
  return `<${ad}>\n${metin.replaceAll("<", "‹")}\n</${ad}>`;
}

const kucuk = (metin: string) => metin.toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();
const sozcukler = (metin: string): string[] => kucuk(metin).match(/\p{L}+|\d+(?:[.,]\d+)*/gu) ?? [];
const BAGLAC = ["ve", "ile", "x"];

/**
 * Değerin her sözcüğü metinde geçiyor mu? Sayı ve kısa sözcük (cm, mm) aynen, uzun
 * sözcük çekim eki farkına izin verilerek aranır. Geçmiyorsa model uydurmuştur.
 */
export function metindeGeciyor(deger: string, metin: string): boolean {
  const kaynak = sozcukler(metin);
  const aranan = sozcukler(deger);
  return (
    aranan.length > 0 &&
    !deger.includes(GIZLENDI) &&
    aranan.every((sozcuk) => {
      if (kaynak.includes(sozcuk) || BAGLAC.includes(sozcuk)) return true;
      if (/\d/.test(sozcuk) || sozcuk.length < 3) return false;
      const kok = sozcuk.slice(0, Math.max(3, Math.min(4, sozcuk.length - 1)));
      return kaynak.some((aday) => aday.startsWith(kok));
    })
  );
}

/** Alıntı metinde aynen geçiyor mu? */
export function alintiVar(alinti: string | null, metin: string): alinti is string {
  return alinti !== null && alinti.trim().length > 0 && kucuk(metin).includes(kucuk(alinti));
}

/** Adet, alıntıdaki sayıyla uyuşuyor mu? "3 bin", "yüz elli" gibi yazımlar kabul edilir. */
export function adetAlintidan(adet: number, alinti: string): boolean {
  const sayilar = alinti.match(/\d+(?:\.\d{3})*/g) ?? [];
  if (sayilar.length === 0 || /bin|milyon|düzine|deste/i.test(alinti)) return true;
  return sayilar.some((sayi) => Number(sayi.replaceAll(".", "")) === adet);
}

/**
 * Akmakta olan JSON'un tamamlanmış bölümünü okur. Yarım kalan değer atılır;
 * ekrana yarım sözcük düşmez. Okunacak bir şey yoksa null döner.
 */
export function yarimJsonOku(metin: string): unknown {
  const acik: string[] = [];
  let tamam = "";
  let tirnakta = false;
  for (let i = 0; i < metin.length; i++) {
    const harf = metin[i];
    if (tirnakta) {
      if (harf === "\\") i++;
      else if (harf === '"') tirnakta = false;
    } else if (harf === '"') tirnakta = true;
    else if (harf === "{") acik.unshift("}");
    else if (harf === "[") acik.unshift("]");
    else if (harf === "}" || harf === "]") {
      acik.shift();
      tamam = metin.slice(0, i + 1) + acik.join("");
    } else if (harf === ",") tamam = metin.slice(0, i) + acik.join("");
  }
  return jsonOku(tamam);
}

export function jsonOku(metin: string): unknown {
  try {
    return JSON.parse(metin);
  } catch {
    return null;
  }
}
