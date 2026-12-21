import { describe, expect, it } from "vitest";
import { enAzSiparis, gecerliBirimFiyat, kademeAraliklari, kademeHatalari } from "./kurallar";

const k = (en_az_adet: number, birim_fiyat_kurus: number) => ({ en_az_adet, birim_fiyat_kurus });
// Bilerek karışık sırada: veritabanı sıra garantisi vermez.
const KADEMELER = [k(2000, 3400), k(100, 4000), k(500, 3680)];

describe("gecerliBirimFiyat", () => {
  it.each([
    [99, null],
    [100, 4000],
    [101, 4000],
    [499, 4000],
    [500, 3680],
    [501, 3680],
    [1999, 3680],
    [2000, 3400],
    [10_000_000, 3400],
  ])("%i adette sınır doğru uygulanır", (adet, fiyat) => {
    expect(gecerliBirimFiyat(KADEMELER, adet)).toBe(fiyat);
  });

  it.each([0, -5, 100.5, Number.NaN, Number.POSITIVE_INFINITY])("geçersiz adette null döner: %d", (adet) => {
    expect(gecerliBirimFiyat(KADEMELER, adet)).toBeNull();
  });

  it("kademesi olmayan üründe null döner", () => {
    expect(gecerliBirimFiyat([], 100)).toBeNull();
    expect(enAzSiparis([])).toBeNull();
  });
});

describe("kademeAraliklari", () => {
  it("aralıklar boşluksuz ve çakışmadan birbirini izler", () => {
    expect(kademeAraliklari(KADEMELER)).toEqual([
      { enAz: 100, enCok: 499, birimFiyatKurus: 4000 },
      { enAz: 500, enCok: 1999, birimFiyatKurus: 3680 },
      { enAz: 2000, enCok: null, birimFiyatKurus: 3400 },
    ]);
    expect(enAzSiparis(KADEMELER)).toBe(100);
  });
});

describe("kademeHatalari", () => {
  it("artan adet ve azalan ya da eşit fiyat geçerlidir", () => {
    expect(kademeHatalari([k(1, 500), k(10, 500), k(20, 450)])).toEqual([]);
  });

  it("çakışan adedi ve artan fiyatı satırıyla bildirir", () => {
    expect(kademeHatalari([k(10, 500), k(10, 400), k(5, 450)])).toMatchObject([
      { sira: 1, alan: "adet" },
      { sira: 2, alan: "adet" },
      { sira: 2, alan: "fiyat" },
    ]);
  });
});
