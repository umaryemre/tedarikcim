import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GonderiKarti } from "./gonderi-karti";

const GONDERI = {
  id: "0b63a77e-3062-4a1f-8cdc-eb14fa0e3041",
  tur: "uretim_talebi",
  baslik: "<b>Logolu</b> iş tulumu",
  adet: 12500,
  sehir: "Bursa",
  gorunurluk: "herkes",
  durum: "yayinda",
  olusturulma: "2026-12-14T10:00:00+00:00",
  kategori: { ad: "Tekstil" },
  firma: { ad: "Yıldız Giyim", dogrulandi: true },
  kapak: null,
} as const;

const ciz = (ek = {}) => renderToStaticMarkup(<GonderiKarti gonderi={{ ...GONDERI, ...ek }} />);

describe("GonderiKarti", () => {
  it("tür, adet, kategori, firma, rozet ve tarihi gösterir", () => {
    const metni = ciz().replace(/<[^>]+>/g, "");
    for (const metin of [
      "Üretim talebi",
      "12.500 adet",
      "Tekstil",
      "Yıldız Giyim",
      "Doğrulanmış",
      "14 Aralık 2026",
    ]) {
      expect(metni).toContain(metin);
    }
  });

  it("başlıktaki HTML düz metin olarak basılır", () => {
    expect(ciz()).toContain("&lt;b&gt;Logolu&lt;/b&gt; iş tulumu");
  });

  it("görselsiz kart aynı alanı simgeyle doldurur", () => {
    const alan = /aspect-3\/2/;
    expect(ciz()).toMatch(alan);
    expect(ciz()).not.toContain("<img");
    expect(ciz({ kapak: "/kapak.jpg" })).toMatch(alan);
    expect(ciz({ kapak: "/kapak.jpg" })).toContain("<img");
  });

  it("firması olmayan ve kapalı ilan bozulmadan görünür", () => {
    const html = ciz({ firma: null, kategori: null, durum: "kapandi" });
    expect(html).toContain("Firma bilgisi eklenmemiş");
    expect(html).toContain("Kapandı");
    expect(html).not.toContain("Doğrulanmış");
  });
});
