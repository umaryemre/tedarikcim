import { describe, expect, it } from "vitest";
import { gidenKutusu } from "./giden";
import { canliMesajEkle, mesajlariBirlestir, sayfayiTazele } from "./kurallar";
import { mesajSemasi } from "./sema";

const mesaj = (id: string, olusturulma: string, icerik = id) => ({
  id,
  gonderen_id: "g",
  icerik,
  olusturulma,
});
const a = mesaj("a", "2026-12-21T10:00:00.1+00:00");
const b = mesaj("b", "2026-12-21T10:00:01+00:00");
const c = mesaj("c", "2026-12-21T10:00:01+00:00");

describe("mesajları birleştirme", () => {
  it("eskiden yeniye sıralar; aynı andakileri kimliğe göre dizer", () => {
    expect(mesajlariBirlestir([c], [b, a]).map(({ id }) => id)).toEqual(["a", "b", "c"]);
  });

  it("aynı mesajı iki kez göstermez, son gelen halini tutar", () => {
    const sonuc = mesajlariBirlestir([a, b], [{ ...b, icerik: "[gizlendi]" }]);
    expect(sonuc).toHaveLength(2);
    expect(sonuc[1].icerik).toBe("[gizlendi]");
  });
});

describe("canlı gelen mesaj", () => {
  it("yeni mesajı ekler; yüklenmemiş bölümdeki eski mesajı eklemez", () => {
    expect(canliMesajEkle({ mesajlar: [b], sonraki: "eski" }, c).mesajlar).toEqual([b, c]);
    expect(canliMesajEkle({ mesajlar: [b], sonraki: "eski" }, a).mesajlar).toEqual([b]);
    expect(canliMesajEkle({ mesajlar: [b], sonraki: null }, a).mesajlar).toEqual([a, b]);
  });
});

describe("yeniden bağlanınca tazeleme", () => {
  it("arada gelenleri ekler, eskiye giden imleci korur", () => {
    expect(
      sayfayiTazele({ mesajlar: [a, b], sonraki: "eski" }, { mesajlar: [b, c], sonraki: "yeni" }),
    ).toEqual({ mesajlar: [a, b, c], sonraki: "eski" });
  });

  it("arada boşluk kalacaksa yalnızca yeni sayfayı gösterir", () => {
    const yeni = { mesajlar: [c], sonraki: "yeni" };
    expect(sayfayiTazele({ mesajlar: [a], sonraki: null }, yeni)).toBe(yeni);
  });

  it("boş sohbette gelen sayfayı olduğu gibi alır", () => {
    expect(
      sayfayiTazele({ mesajlar: [], sonraki: null }, { mesajlar: [a], sonraki: "x" }),
    ).toEqual({ mesajlar: [a], sonraki: "x" });
  });
});

describe("gönderilmeyi bekleyen mesajlar", () => {
  const ID = "00000000-0000-4000-8000-000000000001";
  const depoKur = () => {
    const veri = new Map<string, string>();
    return {
      getItem: (ad: string) => veri.get(ad) ?? null,
      setItem: (ad: string, deger: string) => void veri.set(ad, deger),
      removeItem: (ad: string) => void veri.delete(ad),
    };
  };

  it("mesajı saklar, yeniden eklenince çoğaltmaz, gönderilince siler", () => {
    const depo = depoKur();
    const kutu = gidenKutusu(() => depo, "k1", "s1");
    kutu.ekle({ id: ID, icerik: "Merhaba" });
    kutu.ekle({ id: ID, icerik: "Merhaba" });
    expect(kutu.oku()).toEqual([{ id: ID, icerik: "Merhaba" }]);
    expect(gidenKutusu(() => depo, "k2", "s1").oku()).toEqual([]);
    kutu.sil(ID);
    expect(kutu.oku()).toEqual([]);
  });

  it("bozuk kayıt ya da kapalı depolama hata fırlatmaz", () => {
    const depo = depoKur();
    depo.setItem("giden:k:s", '{"bozuk":');
    expect(gidenKutusu(() => depo, "k", "s").oku()).toEqual([]);
    const kapali = gidenKutusu(() => {
      throw new Error("kapalı");
    }, "k", "s");
    expect(kapali.oku()).toEqual([]);
    expect(() => kapali.ekle({ id: ID, icerik: "x" })).not.toThrow();
  });
});

describe("mesaj şeması", () => {
  const govde = {
    id: "00000000-0000-4000-8000-000000000001",
    sohbet_id: "00000000-0000-4000-8000-000000000002",
  };

  it("boşlukları kırpar; boş ve uzun mesaja Türkçe ileti verir", () => {
    expect(mesajSemasi.parse({ ...govde, icerik: "  a\r\nb " }).icerik).toBe("a\nb");
    const ileti = (icerik: string) =>
      mesajSemasi.safeParse({ ...govde, icerik }).error?.issues[0].message;
    expect(ileti("   ")).toBe("Mesajınızı yazın.");
    expect(ileti("a".repeat(2001))).toBe("Mesaj en fazla 2000 karakter olabilir.");
  });
});
