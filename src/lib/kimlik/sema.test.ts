import { describe, expect, it } from "vitest";
import { alanHatalari } from "@/lib/form/sonuc";
import { kayitSemasi, onaySemasi, yeniParolaSemasi } from "./sema";

const gecerli = {
  ad_soyad: " Ayşe Yıldız ",
  eposta: " Ayse@Firma.com ",
  parola: "Deneme1234!",
  roller: ["alici", "uretici", "alici"],
};
const hatalar = (degisen: object) => {
  const sonuc = kayitSemasi.safeParse({ ...gecerli, ...degisen });
  return sonuc.success ? {} : alanHatalari(sonuc.error);
};

describe("kayitSemasi", () => {
  it("birden fazla rolü kabul eder, metinleri düzeltir", () => {
    expect(kayitSemasi.parse(gecerli)).toEqual({
      ad_soyad: "Ayşe Yıldız",
      eposta: "ayse@firma.com",
      parola: "Deneme1234!",
      roller: ["alici", "uretici"],
    });
  });

  it("yönetici rolünü ve rolsüz kaydı reddeder", () => {
    expect(hatalar({ roller: ["alici", "yonetici"] })).toHaveProperty("roller");
    expect(hatalar({ roller: [] }).roller).toBe("En az bir hesap türü seçin.");
  });

  it("alan hataları Türkçedir", () => {
    expect(hatalar({ ad_soyad: "", eposta: "ayse", parola: "kisa" })).toEqual({
      ad_soyad: "Adınızı ve soyadınızı yazın.",
      eposta: "E-posta adresini ad@firma.com biçiminde yazın.",
      parola: "Parola en az 8 karakter olmalı.",
    });
  });

  it("72 baytı aşan parolayı reddeder (Türkçe harf 2 bayttır)", () => {
    expect(hatalar({ parola: "ş".repeat(36) })).toEqual({});
    expect(hatalar({ parola: "ş".repeat(37) })).toHaveProperty("parola");
  });
});

it("parola tekrarı aynı olmalıdır", () => {
  const sonuc = yeniParolaSemasi.safeParse({ parola: "Deneme1234!", parola_tekrar: "Deneme1234" });
  expect(sonuc.success ? {} : alanHatalari(sonuc.error)).toEqual({
    parola_tekrar: "İki parola aynı değil.",
  });
});

it("onay bağlantısında yalnızca bilinen türler geçer", () => {
  const token_hash = "pkce_0123456789abcdef";
  expect(onaySemasi.safeParse({ token_hash, type: "recovery" }).success).toBe(true);
  expect(onaySemasi.safeParse({ token_hash, type: "invite" }).success).toBe(false);
  expect(onaySemasi.safeParse({ token_hash: "<b>", type: "email" }).success).toBe(false);
});
