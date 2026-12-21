import { describe, expect, it } from "vitest";
import { aramaMetni, BOS_FILTRE, filtreAdresi, filtreOku } from "./filtre";

const oku = (adres: string) =>
  filtreOku(Object.fromEntries(new URL(adres, "http://site.invalid").searchParams));

describe("akış filtresi", () => {
  it("adrese yazılan filtre aynen geri okunur", () => {
    const filtre = {
      ara: "İş tulumu & önlük %50",
      tur: "uretim_talebi" as const,
      kategori: "tekstil-giyim",
      dogrulanmis: true,
    };
    expect(oku(filtreAdresi(filtre))).toEqual(filtre);
    expect(oku(filtreAdresi(filtre, "2026-01-01T00:00:00+00:00_x"))).toEqual(filtre);
  });

  it("boş filtre adrese yazılmaz", () => {
    expect(filtreAdresi(BOS_FILTRE)).toBe("/akis");
    expect(oku("/akis?ara=&tur=&kategori=")).toEqual(BOS_FILTRE);
  });

  it("bozuk ya da yinelenen değer yok sayılır", () => {
    expect(
      filtreOku({ ara: ["a", "b"], tur: "hepsi", kategori: "a';--", dogrulanmis: "evet" }),
    ).toEqual(BOS_FILTRE);
  });

  it("arama metni sadeleştirilir", () => {
    expect(aramaMetni("  iş \u0000\n tulumu ")).toBe("iş tulumu");
    expect(aramaMetni("  %_-' ")).toBe("");
    expect(aramaMetni("a".repeat(500))).toHaveLength(100);
    expect(aramaMetni("a".repeat(99) + "😀")).toBe("a".repeat(99));
  });
});
