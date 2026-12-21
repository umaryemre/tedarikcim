import { describe, expect, it } from "vitest";
import { ILLER } from "./iller";
import { firmaSemasi, kisiselSemasi, ureticiFirmaSemasi } from "./sema";

const firma = { ad: "Yıldız Tekstil", sehir: "Bursa", ilce: "", aciklama: "a\r\nb" };

describe("firma şeması", () => {
  it("81 il vardır ve yinelenmez", () => {
    expect(new Set(ILLER).size).toBe(81);
  });

  it("boş alanı null yapar, satır sonunu tek karaktere indirir", () => {
    expect(firmaSemasi.parse(firma)).toEqual({ ad: "Yıldız Tekstil", sehir: "Bursa", ilce: null, aciklama: "a\nb" });
  });

  it("üretici olmayandan gelen kapora oranı ve yetenek yok sayılır", () => {
    const sonuc = firmaSemasi.parse({ ...firma, kapora_orani: "50", yetenekler: ["Seri üretim"], dogrulandi: true });
    expect(Object.keys(sonuc).sort()).toEqual(["aciklama", "ad", "ilce", "sehir"]);
  });

  it("üreticide yalnızca izinli kapora oranı ve yetenek geçer", () => {
    expect(ureticiFirmaSemasi.parse({ ...firma, kapora_orani: "50", yetenekler: [] }).kapora_orani).toBe(50);
    expect(ureticiFirmaSemasi.safeParse({ ...firma, kapora_orani: "20" }).success).toBe(false);
    expect(ureticiFirmaSemasi.safeParse({ ...firma, kapora_orani: "30", yetenekler: ["Uydurma"] }).success).toBe(false);
  });
});

it("telefon isteğe bağlıdır ama biçimi denetlenir", () => {
  expect(kisiselSemasi.parse({ ad_soyad: "Ayşe Yıldız", telefon: "" }).telefon).toBeNull();
  expect(kisiselSemasi.safeParse({ ad_soyad: "Ayşe Yıldız", telefon: "0532 111 22 33" }).success).toBe(true);
  expect(kisiselSemasi.safeParse({ ad_soyad: "Ayşe Yıldız", telefon: "abc" }).success).toBe(false);
});
