import { describe, expect, it } from "vitest";
import { alanHatalari, formVerisi } from "@/lib/form/sonuc";
import { COKLU_ALANLAR, urunDuzenlemeSemasi, yeniUrunSemasi } from "./sema";

const KIMLIK = "0b63a77e-3062-4a1f-8cdc-eb14fa0e3041";

function form(ek: Record<string, string | string[] | File> = {}) {
  const veri = new FormData();
  const alanlar = {
    ad: "  Ayçiçek   yağı 5 L ",
    kategori_id: KIMLIK,
    birim: "koli",
    stok_adedi: "2.500",
    kademe_adet: ["100", "500"],
    kademe_fiyat: ["1.250,00", "1.199,9"],
    ...ek,
  };
  for (const [ad, deger] of Object.entries(alanlar)) {
    for (const tek of Array.isArray(deger) ? deger : [deger]) veri.append(ad, tek);
  }
  return formVerisi(veri, COKLU_ALANLAR);
}
const hatalar = (ek: Record<string, string | string[] | File>) => {
  const sonuc = yeniUrunSemasi.safeParse(form(ek));
  return sonuc.success ? {} : alanHatalari(sonuc.error);
};

describe("yeniUrunSemasi", () => {
  it("formu satırlara ve kuruşa çevirir", () => {
    expect(yeniUrunSemasi.parse(form())).toMatchObject({
      ad: "Ayçiçek yağı 5 L",
      aciklama: "",
      stok_adedi: 2500,
      kademeler: [
        { en_az_adet: 100, birim_fiyat_kurus: 125000 },
        { en_az_adet: 500, birim_fiyat_kurus: 119990 },
      ],
    });
  });

  it.each([
    ["42", 4200],
    ["0,05", 5],
    ["19,99", 1999],
    ["1.000.000,00", 100_000_000],
    [" 12,5 ₺ ", 1250],
  ])("fiyat %j → %i kuruş", (yazilan, kurus) => {
    const veri = yeniUrunSemasi.parse(form({ kademe_adet: "1", kademe_fiyat: yazilan }));
    expect(veri.kademeler[0].birim_fiyat_kurus).toBe(kurus);
  });

  it.each([
    ["", "Birim fiyat yazın."],
    ["12.50", "Fiyatı 42,50 biçiminde yazın."],
    ["12,505", "Fiyatı 42,50 biçiminde yazın."],
    ["-5", "Fiyatı 42,50 biçiminde yazın."],
    ["0", "Birim fiyat sıfırdan büyük olmalı."],
    ["1.000.000,01", "Birim fiyat en fazla 1.000.000,00\u00a0₺ olabilir."],
  ])("geçersiz fiyat %j satırında bildirilir", (yazilan, ileti) => {
    expect(hatalar({ kademe_fiyat: ["100", yazilan] })["kademe_fiyat.1"]).toBe(ileti);
  });

  it("çakışan adet ve artan fiyat, kademenin kendi alanında bildirilir", () => {
    expect(hatalar({ kademe_adet: ["100", "100"], kademe_fiyat: ["10", "11"] })).toMatchObject({
      "kademe_adet.1": "Bu adet, önceki kademenin adedinden büyük olmalı.",
      "kademe_fiyat.1": "Adet arttıkça fiyat artamaz. Önceki kademeyi aşmayın.",
    });
  });

  it("stok sıfır olabilir, eksi olamaz; en az sipariş en az 1'dir", () => {
    expect(hatalar({ stok_adedi: "0" })).toEqual({});
    expect(hatalar({ stok_adedi: "-1" })).toHaveProperty("stok_adedi");
    expect(hatalar({ kademe_adet: ["0", "500"] })["kademe_adet.0"]).toBe("Adet en az 1 olmalı.");
  });

  it("listede olmayan birimi, eksik kademeyi ve eşleşmeyen sütunu reddeder", () => {
    expect(hatalar({ birim: "düzine" }).birim).toBe("Listeden bir birim seçin.");
    expect(hatalar({ kademe_adet: [], kademe_fiyat: [] })).toHaveProperty("kademe_adet");
    expect(hatalar({ kademe_adet: ["1", "2"], kademe_fiyat: ["5"] })).toHaveProperty("kademe_adet");
    const cok = Array.from({ length: 11 }, (_, sira) => String(sira + 1));
    expect(hatalar({ kademe_adet: cok, kademe_fiyat: cok.map(() => "5") })).toHaveProperty("kademe_adet");
  });
});

it("düzenlemede kalan görselle birlikte yeni görsel gönderilemez", () => {
  const gorsel = new File(["x"], "a.jpg", { type: "image/jpeg" });
  const temel = { urun_id: KIMLIK, kalan_gorsel: KIMLIK };
  expect(urunDuzenlemeSemasi.safeParse(form(temel)).success).toBe(true);
  expect(urunDuzenlemeSemasi.safeParse(form({ ...temel, gorseller: gorsel })).success).toBe(false);
});
