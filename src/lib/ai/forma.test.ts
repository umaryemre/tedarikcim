import { describe, expect, it } from "vitest";
import { aciklamayaYaz, parcaAciklamasi, yanitlariYaz } from "./forma";

describe("aciklamayaYaz", () => {
  it("değerleri sona ekler, ikinci aktarımda çoğaltmaz", () => {
    const ilk = aciklamayaYaz("Masa istiyorum.", { malzeme: "meşe", olcu: "120x60 cm" });
    expect(ilk).toBe("Masa istiyorum.\n\nMalzeme: meşe\nÖlçü: 120x60 cm");
    expect(aciklamayaYaz(ilk, { malzeme: "meşe", olcu: "120x60 cm" })).toBe(ilk);
    expect(aciklamayaYaz(ilk, { malzeme: "çam $&", olcu: null })).toContain("Malzeme: çam $&\nÖlçü: 120x60 cm");
  });
  it("değer yoksa ya da sığmazsa metne dokunmaz", () => {
    expect(aciklamayaYaz("Masa", { malzeme: null, olcu: null })).toBe("Masa");
    const uzun = "a".repeat(4995);
    expect(aciklamayaYaz(uzun, { malzeme: "meşe", olcu: null })).toBe(uzun);
  });
});

it("yalnızca yanıtlanan sorular açıklamaya yazılır", () => {
  const yanitlar = [{ soru: "Ölçü nedir?", yanit: " 120x60 " }, { soru: "Renk?", yanit: " " }];
  expect(yanitlariYaz("Masa", yanitlar)).toBe("Masa\n\nÖlçü nedir? 120x60");
  expect(yanitlariYaz("Masa", [yanitlar[1]])).toBe("Masa");
});

it("parça açıklaması yalnızca dolu değerleri yazar", () => {
  expect(parcaAciklamasi({ ad: "Tabla", malzeme: "MDF", uretim_yontemi: "CNC kesim", adet: 1 })).toBe(
    "Malzeme: MDF\nÜretim yöntemi: CNC kesim",
  );
  expect(parcaAciklamasi({ ad: "Tabla", malzeme: null, uretim_yontemi: null, adet: 1 })).toBe("");
});
