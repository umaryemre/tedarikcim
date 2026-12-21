import { describe, expect, it } from "vitest";
import { alanHatalari } from "@/lib/form/sonuc";
import { sikayetSemasi } from "@/lib/sikayet/sema";
import { askiSemasi, ilanKarariSemasi, kullaniciFiltresiOku, kullanicilarAdresi } from "./sema";

const ID = "11111111-1111-4111-8111-111111111111";
const GEREKCE = "İlan yanıltıcı bilgi içeriyor.";
const hatalar = (sema: typeof ilanKarariSemasi | typeof askiSemasi | typeof sikayetSemasi, veri: object) => {
  const sonuc = sema.safeParse(veri);
  return sonuc.success ? {} : alanHatalari(sonuc.error);
};

describe("yönetici kararı şemaları", () => {
  it("gerekçe zorunludur ve boşluk sayılmaz", () => {
    expect(hatalar(ilanKarariSemasi, { gonderi_id: ID, karar: "kaldir" }).gerekce).toContain("en az 10");
    expect(hatalar(askiSemasi, { kullanici_id: ID, askida: "1", gerekce: " ".repeat(20) }).gerekce).toContain("en az 10");
    expect(hatalar(askiSemasi, { kullanici_id: ID, askida: "1", gerekce: "a".repeat(1001) }).gerekce).toContain("en fazla");
  });

  it("karar seçilmeli; yersiz kararı görülen bir şikâyet ister", () => {
    expect(hatalar(ilanKarariSemasi, { gonderi_id: ID, gerekce: GEREKCE }).karar).toBe("Bir karar seçin.");
    expect(hatalar(ilanKarariSemasi, { gonderi_id: ID, karar: "yersiz", gerekce: GEREKCE })).toHaveProperty("karar");
    const son = "2026-12-21T10:00:00.123456+00:00";
    expect(ilanKarariSemasi.parse({ gonderi_id: ID, karar: "yersiz", son, gerekce: GEREKCE }).son).toBe(son);
  });

  it("askı değerini mantıksal değere çevirir", () => {
    expect(askiSemasi.parse({ kullanici_id: ID, askida: "0", gerekce: GEREKCE }).askida).toBe(false);
    // Örnek verinin md5 kimliği.
    const md5 = "25f1cad7-c547-4168-46db-5af1cd122a1a";
    expect(askiSemasi.parse({ kullanici_id: md5, askida: "1", gerekce: GEREKCE }).kullanici_id).toBe(md5);
    expect(askiSemasi.safeParse({ kullanici_id: ID, askida: "evet", gerekce: GEREKCE }).success).toBe(false);
  });
});

describe("şikâyet şeması", () => {
  it("neden ister; “diğer” nedeninde açıklama zorunludur", () => {
    expect(hatalar(sikayetSemasi, { gonderi_id: ID }).neden).toBe("Şikâyetin nedenini seçin.");
    expect(hatalar(sikayetSemasi, { gonderi_id: ID, neden: "diger", aciklama: "kısa" }).aciklama).toContain("10 karakter");
    expect(sikayetSemasi.safeParse({ gonderi_id: ID, neden: "mukerrer", aciklama: "" }).success).toBe(true);
  });
});

describe("kullanıcı filtresi", () => {
  it("adresle karşılıklı çevrilir, bozuk değeri yok sayar", () => {
    const filtre = kullaniciFiltresiOku({ ara: " Kaya ", askida: "1" });
    expect(filtre).toEqual({ ara: "Kaya", askida: true });
    expect(kullanicilarAdresi(filtre)).toBe("/yonetim/kullanicilar?ara=Kaya&askida=1");
    expect(kullaniciFiltresiOku({ ara: ["x"], askida: "evet" })).toEqual({ ara: "", askida: false });
    expect(kullanicilarAdresi({ ara: "", askida: false })).toBe("/yonetim/kullanicilar");
  });
});
