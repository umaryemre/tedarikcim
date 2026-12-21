import { describe, expect, it } from "vitest";
import { cokDeneme, sureYaz, yazmaSiniri } from "./bekleme";

describe("bekleme süresi", () => {
  it.each([
    [0.4, "1 saniye"],
    [45, "45 saniye"],
    [61, "2 dakika"],
    [900, "15 dakika"],
    [3600, "1 saat"],
    [3700, "1 saat 2 dakika"],
  ])("%d saniye: %s", (saniye, metin) => expect(sureYaz(saniye)).toBe(metin));

  it("ileti süreyi söyler; süre bilinmiyorsa da yol gösterir", () => {
    expect(cokDeneme(720).hata).toBe("Çok fazla deneme yapıldı. 12 dakika sonra yeniden deneyin.");
    expect(cokDeneme().hata).toBe("Çok fazla deneme yapıldı. Birkaç dakika sonra yeniden deneyin.");
  });

  it("veritabanı sınırının süresi hatanın ayrıntısından okunur", () => {
    expect(yazmaSiniri({ code: "PT429", details: "120" })?.hata).toContain("2 dakika");
    expect(yazmaSiniri({ code: "PT429", details: null })?.hata).toContain("Birkaç dakika");
    expect(yazmaSiniri({ code: "42501", details: "120" })).toBeNull();
  });
});
