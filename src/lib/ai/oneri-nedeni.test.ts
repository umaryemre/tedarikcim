import { describe, expect, it } from "vitest";
import { firmaNedeni, talepNedeni } from "./oneri-nedeni";

describe("firmaNedeni", () => {
  it("kaynağa göre firmanın kendi metnini aktarır", () => {
    expect(firmaNedeni("tanitim", "MDF masa tablası üretiyoruz.")).toBe(
      "Tanıtımında “MDF masa tablası üretiyoruz” yazıyor.",
    );
    expect(firmaNedeni("urun", "LED panel 60x60")).toBe("Kataloğunda “LED panel 60x60” var.");
    expect(firmaNedeni("yetenek", "Kalıp yapımı")).toBe("Yetenekleri arasında “Kalıp yapımı” var.");
  });

  it("uzun metni kısaltır, satır sonlarını tek satıra indirir", () => {
    const neden = firmaNedeni("tanitim", `Birinci\nsatır ${"x".repeat(400)}`);
    expect(neden).toContain("“Birinci satır x");
    expect(neden).toContain("…”");
    expect(neden.length).toBeLessThan(180);
  });
});

describe("talepNedeni", () => {
  it("parça eşleştiyse parçanın adını, yoksa talebin tamamını söyler", () => {
    expect(talepNedeni("tanitim", "Kaynak yapıyoruz.", "İskelet")).toBe(
      "Tanıtımınızdaki “Kaynak yapıyoruz”, talebin “İskelet” parçasına yakın.",
    );
    expect(talepNedeni("urun", "Penye tişört", null)).toBe(
      "Kataloğunuzdaki “Penye tişört” bu talebe yakın.",
    );
  });
});
