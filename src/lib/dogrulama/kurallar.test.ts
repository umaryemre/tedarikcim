import { describe, expect, it } from "vitest";
import { dosyaTuruBul, imlecOku, imlecYaz, vergiNoGecerli } from "./kurallar";

describe("vergiNoGecerli", () => {
  it.each(["1234567890", "9876543217"])("geçerli vergi kimlik numarası: %s", (no) => {
    expect(vergiNoGecerli(no)).toBe(true);
  });

  it("geçerli T.C. kimlik numarası (şahıs işletmesi)", () => {
    expect(vergiNoGecerli("10000000146")).toBe(true);
  });

  it("sağlama basamağının yalnızca bir değerini kabul eder", () => {
    const gecerliler = Array.from({ length: 10 }, (_, son) => `123456789${son}`).filter(vergiNoGecerli);
    expect(gecerliler).toEqual(["1234567890"]);
  });

  it.each([
    ["boş", ""],
    ["9 hane", "123456789"],
    ["12 hane", "123456789012"],
    ["harf", "12345678A0"],
    ["satır sonu", "1234567890\n"],
    ["hepsi sıfır", "0000000000"],
    ["yanlış sağlama (VKN)", "1234567891"],
    ["yanlış 10. basamak (TCKN)", "10000000156"],
    ["yanlış 11. basamak (TCKN)", "10000000147"],
    ["sıfırla başlayan TCKN", "00000000000"],
  ])("reddeder: %s", (_ad, no) => {
    expect(vergiNoGecerli(no)).toBe(false);
  });
});

describe("dosyaTuruBul", () => {
  const metin = (deger: string) => new TextEncoder().encode(deger);

  it("türü dosyanın ilk baytlarından bulur", () => {
    expect(dosyaTuruBul(metin("%PDF-1.7\n"))?.uzanti).toBe("pdf");
    expect(dosyaTuruBul(Uint8Array.of(0xff, 0xd8, 0xff, 0xe0))?.uzanti).toBe("jpg");
    expect(dosyaTuruBul(Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.uzanti).toBe("png");
  });

  it("başka içeriği ve boş dosyayı reddeder", () => {
    expect(dosyaTuruBul(metin("<script>alert(1)</script>"))).toBeNull();
    expect(dosyaTuruBul(metin("MZ"))).toBeNull();
    expect(dosyaTuruBul(new Uint8Array())).toBeNull();
  });
});

describe("sayfalama imleci", () => {
  const imlec = { zaman: "2026-12-21T10:00:00.123456+00:00", id: "0b63a77e-3062-4a1f-8cdc-eb14fa0e3041" };

  it("yazılan imleç aynen okunur", () => {
    expect(imlecOku(imlecYaz(imlec))).toEqual(imlec);
  });

  it("süzgece sızabilecek metni kabul etmez", () => {
    for (const kotu of [undefined, "", ["a"], 'x",id.gt.0', `${imlecYaz(imlec)},durum.eq.onaylandi`]) {
      expect(imlecOku(kotu)).toBeNull();
    }
  });
});
