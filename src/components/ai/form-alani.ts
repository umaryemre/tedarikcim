/** İlan formunun denetimsiz alanlarını okur ve yazar. */
type Alan = HTMLInputElement | HTMLTextAreaElement;

function alan(oge: HTMLElement | null, ad: string): Alan | null {
  const bulunan = oge?.closest("form")?.elements.namedItem(ad);
  return bulunan instanceof HTMLInputElement || bulunan instanceof HTMLTextAreaElement
    ? bulunan
    : null;
}

export const alanOku = (oge: HTMLElement | null, ad: string) => alan(oge, ad)?.value ?? "";

export function alanYaz(oge: HTMLElement | null, ad: string, deger: string) {
  const hedef = alan(oge, ad);
  if (hedef) hedef.value = deger;
  return hedef;
}
