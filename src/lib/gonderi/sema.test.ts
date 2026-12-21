import { describe, expect, it } from "vitest";
import { gunYaz } from "@/lib/bicim";
import { alanHatalari, formVerisi } from "@/lib/form/sonuc";
import { acilabilirTurler, sigdir } from "./kurallar";
import { COKLU_ALANLAR, gonderiDuzenlemeSemasi, yeniGonderiSemasi } from "./sema";

const KIMLIK = "0b63a77e-3062-4a1f-8cdc-eb14fa0e3041";
const GUN = 24 * 60 * 60 * 1000;
const MB = 1024 * 1024;
const gorsel = (bayt = 10, type = "image/jpeg") => new File([new Uint8Array(bayt)], "a.jpg", { type });

type Alanlar = Record<string, string | File | (string | File)[]>;

const GECERLI: Alanlar = {
  tur: "uretim_talebi",
  baslik: "  Logolu   iş tulumu ",
  aciklama: "Pamuklu kumaş.\r\nBeş beden.",
  kategori_id: KIMLIK,
  adet: "3.000",
  sehir: "Bursa",
  gorunurluk: "herkes",
  son_tarih: "",
};

/** Tarayıcının göndereceği FormData'yı kurar. */
function form(ek: Alanlar = {}) {
  const veri = new FormData();
  for (const [ad, deger] of Object.entries({ ...GECERLI, ...ek })) {
    for (const tek of [deger].flat()) veri.append(ad, tek);
  }
  return formVerisi(veri, COKLU_ALANLAR);
}

function hatalar(ek: Alanlar) {
  const sonuc = yeniGonderiSemasi.safeParse(form(ek));
  return sonuc.success ? {} : alanHatalari(sonuc.error);
}

describe("yeniGonderiSemasi", () => {
  it("geçerli formu düzenleyip kabul eder", () => {
    // Boş dosya alanı tarayıcıda boş bir dosya gönderir.
    expect(yeniGonderiSemasi.parse(form({ gorseller: new File([], "") }))).toMatchObject({
      baslik: "Logolu iş tulumu",
      aciklama: "Pamuklu kumaş.\nBeş beden.",
      adet: 3000,
      son_tarih: null,
      gorseller: [],
      parcalar: [],
    });
  });

  it("boş formda her alan için çözümü söyleyen Türkçe ileti verir", () => {
    const sonuc = yeniGonderiSemasi.safeParse(formVerisi(new FormData(), COKLU_ALANLAR));
    expect(alanHatalari(sonuc.error!)).toEqual({
      tur: "İlan türünü seçin.",
      baslik: "Başlık yazın.",
      aciklama: "Açıklama yazın.",
      kategori_id: "Listeden bir kategori seçin.",
      adet: "Adet yazın.",
      sehir: "Listeden bir şehir seçin.",
      gorunurluk: "İlanı kimlerin göreceğini seçin.",
    });
  });

  it.each([
    ["0", "Adet en az 1 olmalı."],
    ["-5", "Adedi yalnızca rakamla yazın. Örnek: 3000"],
    ["1.5", "Adedi yalnızca rakamla yazın. Örnek: 3000"],
    ["1e3", "Adedi yalnızca rakamla yazın. Örnek: 3000"],
    ["99999999999", "Adet en fazla 100.000.000 olabilir."],
  ])("geçersiz adet %s reddedilir", (adet, ileti) => {
    expect(hatalar({ adet })).toEqual({ adet: ileti });
  });

  it("geçmiş ve bozuk tarih reddedilir, bugün kabul edilir", () => {
    const bugun = gunYaz(new Date());
    const gecmis = gunYaz(new Date(Date.now() - 2 * GUN));
    expect(yeniGonderiSemasi.parse(form({ son_tarih: bugun })).son_tarih).toBe(bugun);
    expect(hatalar({ son_tarih: gecmis }).son_tarih).toContain("bugünden önce");
    expect(hatalar({ son_tarih: "2026-02-31" }).son_tarih).toContain("gün, ay ve yıl");
  });

  it("görselde sayı, tür ve boyut sınırı uygulanır", () => {
    const alti = Array.from({ length: 6 }, () => gorsel());
    expect(hatalar({ gorseller: alti }).gorseller).toContain("En fazla 5");
    expect(hatalar({ gorseller: gorsel(10, "image/svg+xml") }).gorseller).toContain("JPG ya da PNG");
    expect(hatalar({ gorseller: gorsel(5 * MB + 1) }).gorseller).toContain("en fazla 5 MB");
    expect(hatalar({ gorseller: [gorsel(3 * MB), gorsel(3 * MB)] }).gorseller).toContain("toplamı");
  });

  it("parça sütunlarını satıra çevirir", () => {
    const veri = yeniGonderiSemasi.parse(
      form({
        parca_id: ["", KIMLIK],
        parca_ad: ["Gövde", "Fermuar"],
        parca_adet: ["10", "20"],
        parca_aciklama: ["", "Metal"],
      }),
    );
    expect(veri.parcalar).toEqual([
      { ad: "Gövde", adet: 10, aciklama: null },
      { id: KIMLIK, ad: "Fermuar", adet: 20, aciklama: "Metal" },
    ]);
  });

  it("parça hatasını satırıyla bildirir", () => {
    const sonuc = hatalar({
      parca_id: ["", ""],
      parca_ad: ["Gövde", ""],
      parca_adet: ["", "5"],
      parca_aciklama: ["", ""],
    });
    expect(sonuc["parca_ad.1"]).toBe("Parça adını yazın.");
    expect(sonuc["parca_adet.0"]).toBe("Parça adedini yazın.");
    expect(sonuc["parca_ad.0"]).toBeUndefined();
  });

  it("eksik parça sütunu reddedilir", () => {
    expect(hatalar({ parca_ad: "Gövde", parca_adet: "1" }).parca_ad).toContain("eksik");
  });
});

it("düzenlemede kalan ve yeni görsellerin toplamı 5'i aşamaz", () => {
  const sonuc = gonderiDuzenlemeSemasi.safeParse(
    form({
      gonderi_id: KIMLIK,
      kalan_gorsel: Array.from({ length: 4 }, () => KIMLIK),
      gorseller: [gorsel(), gorsel()],
    }),
  );
  expect(alanHatalari(sonuc.error!).gorseller).toContain("En fazla 5");
});

describe("kurallar", () => {
  it("rol, açılabilecek türleri belirler", () => {
    expect(acilabilirTurler(["alici"])).toEqual(["uretim_talebi", "toptan_alim"]);
    expect(acilabilirTurler(["uretici", "toptanci"])).toEqual(["stok_ilani"]);
    expect(acilabilirTurler(["uretici", "yonetici"])).toEqual([]);
  });

  it("görselin oranı korunarak 1600 piksele iner, küçük görsel büyütülmez", () => {
    expect(sigdir(4000, 3000)).toEqual({ en: 1600, boy: 1200 });
    expect(sigdir(1000, 3200)).toEqual({ en: 500, boy: 1600 });
    expect(sigdir(300, 200)).toEqual({ en: 300, boy: 200 });
  });
});
