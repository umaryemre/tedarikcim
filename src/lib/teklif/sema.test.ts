import { describe, expect, it } from "vitest";
import { gunYaz } from "@/lib/bicim";
import { alanHatalari } from "@/lib/form/sonuc";
import { gunEkle } from "./kurallar";
import { kabulSemasi, retSemasi, yeniTeklifSemasi } from "./sema";

const KIMLIK = "0b63a77e-3062-4a1f-8cdc-eb14fa0e3041";
const bugun = gunYaz(new Date());

const form = (ek: Record<string, string> = {}) => ({
  gonderi_id: KIMLIK,
  kapsam: "tamami",
  birim_fiyat: "42,50",
  en_az_adet: "1.000",
  kalip_maliyeti: "",
  numune: "var",
  numune_ucreti: "250",
  sure_gun: "21",
  gecerlilik_tarihi: bugun,
  not_metni: " ",
  ...ek,
});
const hatalar = (ek: Record<string, string>) => {
  const sonuc = yeniTeklifSemasi.safeParse(form(ek));
  return sonuc.success ? {} : alanHatalari(sonuc.error);
};

describe("yeniTeklifSemasi", () => {
  it("formu sütunlara ve kuruşa çevirir; boş ücret belirtilmemiş sayılır", () => {
    expect(yeniTeklifSemasi.parse(form())).toEqual({
      gonderi_id: KIMLIK,
      kapsam: null,
      sutunlar: {
        birim_fiyat_kurus: 4250,
        en_az_adet: 1000,
        kalip_maliyeti_kurus: null,
        numune: true,
        numune_ucreti_kurus: 25000,
        sure_gun: 21,
        gecerlilik_tarihi: bugun,
        not_metni: null,
      },
    });
  });

  it("sıfır ücret korunur; numune yoksa ücreti yazılmaz; parça kimliği geçer", () => {
    const { kapsam, sutunlar } = yeniTeklifSemasi.parse(
      form({ kalip_maliyeti: "0", numune: "yok", kapsam: KIMLIK }),
    );
    expect(kapsam).toBe(KIMLIK);
    expect(sutunlar).toMatchObject({ kalip_maliyeti_kurus: 0, numune: false, numune_ucreti_kurus: null });
  });

  it.each([
    ["birim_fiyat", "", "Birim fiyat yazın."],
    ["birim_fiyat", "0", "Birim fiyat sıfırdan büyük olmalı."],
    ["birim_fiyat", "-5", "Fiyatı 42,50 biçiminde yazın."],
    ["birim_fiyat", "1.000.000,01", "Birim fiyat en fazla 1.000.000,00\u00a0₺ olabilir."],
    ["en_az_adet", "0", "En az adet en az 1 olmalı."],
    ["en_az_adet", "999999999", "En az adet en fazla 100.000.000 olabilir."],
    ["kalip_maliyeti", "-1", "Tutarı 1.250,00 biçiminde yazın."],
    ["kalip_maliyeti", "99999999", "Kalıp maliyeti en fazla 10.000.000,00\u00a0₺ olabilir."],
    ["sure_gun", "0", "Teslim süresi en az 1 gün olmalı."],
    ["sure_gun", "731", "Teslim süresi en fazla 730 gün olabilir."],
    ["sure_gun", "iki hafta", "Süreyi gün olarak, rakamla yazın. Örnek: 21"],
    ["numune", "", "Numune gönderip göndermeyeceğinizi seçin."],
    ["kapsam", "başka", "Neye teklif verdiğinizi seçin."],
    ["gecerlilik_tarihi", "", "Geçerlilik tarihini gün, ay ve yıl olarak seçin."],
    ["gecerlilik_tarihi", gunEkle(bugun, -1), "Geçerlilik tarihi bugünden önce olamaz."],
    ["gecerlilik_tarihi", gunEkle(bugun, 181), "Geçerlilik tarihi en fazla 180 gün sonrası olabilir."],
    ["not_metni", "a".repeat(2001), "Not en fazla 2000 karakter olabilir."],
  ])("%s = %j reddedilir", (ad, deger, ileti) => {
    expect(hatalar({ [ad]: deger })).toEqual({ [ad]: ileti });
  });
});

it("kabul, görülen teklifin sürümünü ister; ret nedeni sınırlıdır", () => {
  expect(kabulSemasi.safeParse({ teklif_id: KIMLIK, surum: "2026-12-21T10:00:00.123456+00:00" }).success).toBe(true);
  expect(kabulSemasi.safeParse({ teklif_id: KIMLIK }).success).toBe(false);
  expect(retSemasi.safeParse({ teklif_id: KIMLIK, ret_nedeni: "a".repeat(501) }).success).toBe(false);
});
