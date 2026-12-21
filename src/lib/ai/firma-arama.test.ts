import { describe, expect, it } from "vitest";
import { tarifSemasi, ureticiBulAdresi } from "./firma-arama";

const ileti = (deger: unknown) => tarifSemasi.safeParse(deger).error?.issues[0].message;

describe("tarifSemasi", () => {
  it("fazla boşluğu ve görünmeyen karakterleri atar", () => {
    expect(tarifSemasi.parse("  ahşap \u0000  masa\n")).toBe("ahşap masa");
  });

  it("yanlış girdide ne yapılacağını Türkçe söyler", () => {
    expect(ileti("ab")).toBe("Aradığınız ürünü en az 3 harfle yazın.");
    expect(ileti("?!…")).toBe("Aradığınız ürünü en az 3 harfle yazın.");
    expect(ileti("x".repeat(201))).toBe("En fazla 200 karakter yazın.");
    expect(ileti(["masa", "sandalye"])).toBe("Aradığınız ürünü tek bir metin olarak yazın.");
  });

  it("adres özel karakterleri kaçırır", () => {
    expect(ureticiBulAdresi("çay & kahve")).toBe("/uretici-bul?ara=%C3%A7ay+%26+kahve");
  });
});
