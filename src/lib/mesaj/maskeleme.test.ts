import { describe, expect, it } from "vitest";
import { GIZLENDI, gizlenmisMi, iletisimMaskele } from "./maskeleme";
import { NUMARA_OLMAYANLAR, NUMARALAR } from "./maskeleme.ornekler";

describe("telefon ve IBAN maskeleme", () => {
  it.each(NUMARALAR)("numarayı cümle içinde gizler: %j", (numara) => {
    expect(iletisimMaskele(numara)).toBe(GIZLENDI);
    expect(iletisimMaskele(`Beni ${numara} üzerinden arayın.`)).toBe(
      `Beni ${GIZLENDI} üzerinden arayın.`,
    );
    expect(iletisimMaskele(`Tel:${numara}, 500 adet`)).toBe(`Tel:${GIZLENDI}, 500 adet`);
  });

  it.each(NUMARA_OLMAYANLAR)("adet, fiyat ve tarihi bozmaz: %j", (metin) => {
    expect(iletisimMaskele(metin)).toBe(metin);
  });

  it("aynı mesajdaki bütün numaraları gizler, kalanını korur", () => {
    expect(
      iletisimMaskele(
        "1.500 adet için 12,50 TL. Cep 0532 123 45 67 / 0212 555 12 34, IBAN TR33 0006 1005 1978 6457 8413 26.",
      ),
    ).toBe(`1.500 adet için 12,50 TL. Cep ${GIZLENDI} / ${GIZLENDI}, IBAN ${GIZLENDI}.`);
  });

  it("metni uzatmaz ve ikinci kez uygulanınca değiştirmez", () => {
    for (const numara of NUMARALAR) {
      const bir = iletisimMaskele(numara);
      expect(bir.length).toBeLessThanOrEqual(numara.length);
      expect(iletisimMaskele(bir)).toBe(bir);
      expect(gizlenmisMi(bir)).toBe(true);
    }
    expect(gizlenmisMi("500 adet")).toBe(false);
  });

  it("en uzun mesajda da hızlıdır", () => {
    const baslangic = performance.now();
    for (const parca of ["5 ", "0 5", "90", "TR3 ", "+9 0 5 3 2 ", "532 123 4 "]) {
      iletisimMaskele(parca.repeat(2000).slice(0, 2000));
    }
    expect(performance.now() - baslangic).toBeLessThan(500);
  });
});
