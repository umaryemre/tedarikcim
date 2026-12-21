import { describe, expect, it } from "vitest";
import { gunSinirlari, kayitAdresi, kayitFiltresiOku } from "./filtre";
import { eylemMetni, kayitAyrintisi, kayitHedefi } from "./metin";

const BOS = { kisi: "", eylem: "", baslangic: "", bitis: "" };
const ID = "11111111-1111-4111-8111-111111111111";

describe("işlem kaydı filtresi", () => {
  it("geçerli değerleri okur ve aynı adresi üretir", () => {
    const filtre = kayitFiltresiOku({
      kisi: "  Ayşe  Kaya ",
      eylem: "itiraz_karari",
      baslangic: "2026-12-01",
      bitis: "2026-12-21",
    });
    expect(filtre).toEqual({
      kisi: "Ayşe Kaya",
      eylem: "itiraz_karari",
      baslangic: "2026-12-01",
      bitis: "2026-12-21",
    });
    const sorgu = new URL(kayitAdresi(filtre), "http://x").searchParams;
    expect(kayitFiltresiOku(Object.fromEntries(sorgu))).toEqual(filtre);
  });

  it("bozuk değer hata vermez, yok sayılır", () => {
    expect(
      kayitFiltresiOku({ kisi: ["a"], eylem: "tablo_sil", baslangic: "2026-13-40", bitis: "dün" }),
    ).toEqual(BOS);
    expect(kayitFiltresiOku({})).toEqual(BOS);
    expect(kayitAdresi(kayitFiltresiOku({}))).toBe("/yonetim/islem-kaydi");
  });

  it("günün sınırlarını Türkiye saatine göre alır; bitiş günü dahildir", () => {
    expect(gunSinirlari({ baslangic: "2026-12-14", bitis: "2026-12-31" })).toEqual({
      ilk: "2026-12-13T21:00:00.000Z",
      son: "2026-12-31T21:00:00.000Z",
    });
    expect(gunSinirlari({ baslangic: "", bitis: "" })).toEqual({ ilk: null, son: null });
  });
});

describe("işlem kaydı metinleri", () => {
  it("işlemi ve ilgili kaydı adlandırır", () => {
    expect(eylemMetni("yazisma_okundu")).toBe("Yazışma okundu");
    expect(eylemMetni("bilinmeyen")).toBe("bilinmeyen");
    expect(eylemMetni("constructor")).toBe("constructor");
    expect(
      kayitHedefi({ hedef_tablo: "gonderiler", hedef_id: ID, ayrinti: { baslik: "Çanta" } }),
    ).toEqual({ ad: "Çanta", yol: `/yonetim/ilanlar/${ID}` });
    expect(kayitHedefi({ hedef_tablo: "itirazlar", hedef_id: ID, ayrinti: {} })?.yol).toBe(
      `/yonetim/itirazlar/${ID}`,
    );
    expect(kayitHedefi({ hedef_tablo: "teklifler", hedef_id: ID, ayrinti: null })).toBeNull();
    expect(kayitHedefi({ hedef_tablo: null, hedef_id: null, ayrinti: {} })).toBeNull();
  });

  it("rolün ve kararın adını yazar", () => {
    expect(kayitAyrintisi({ ayrinti: { rol: "toptanci" } })).toBe("Toptancı");
    expect(kayitAyrintisi({ ayrinti: { sonuc: "iptal" } })).toBe("Anlaşma iptal edildi");
    expect(kayitAyrintisi({ ayrinti: { rol: "patron" } })).toBeNull();
  });
});
