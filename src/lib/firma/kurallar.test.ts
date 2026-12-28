import { describe, expect, it } from "vitest";
import { firmaGorebilir, FIRMA_GOREMEZ, teklifIstegiHatasi } from "./kurallar";

describe("firmaGorebilir", () => {
  it("doğrulanmamış firma yalnızca herkese açık talebi görür", () => {
    expect(firmaGorebilir("herkes", false)).toBe(true);
    expect(firmaGorebilir("dogrulanmis", false)).toBe(false);
    expect(firmaGorebilir("dogrulanmis", true)).toBe(true);
  });
});

describe("teklifIstegiHatasi", () => {
  it("bilinen kodları açıklar, bilinmeyeni genel hataya bırakır", () => {
    expect(teklifIstegiHatasi("42501")).toContain("teklif istenemiyor");
    expect(teklifIstegiHatasi("TI001")).toContain("kapanmış");
    expect(teklifIstegiHatasi("TI002")).toBe(FIRMA_GOREMEZ);
    expect(teklifIstegiHatasi("XX000")).toBeNull();
  });
});
