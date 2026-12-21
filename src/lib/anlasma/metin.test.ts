import { describe, expect, it } from "vitest";
import { ANLASMA_DURUMU_ETIKETI } from "@/lib/etiketler";
import { EYLEMLER, gerekceGerekli, type AnlasmaDurumu } from "./kurallar";
import { listeImleciOku, listeImleciYaz } from "./liste";
import { aciklamaBasligi, durumCumlesi, eylemMetni, olayAdi } from "./metin";

const DURUMLAR = Object.keys(ANLASMA_DURUMU_ETIKETI) as AnlasmaDurumu[];

describe("durum cümlesi", () => {
  const cumle = (durum: AnlasmaDurumu, ek: Partial<Parameters<typeof durumCumlesi>[0]> = {}) =>
    durumCumlesi({ durum, numune: true, tur: "uretim_talebi", ben: "alici", ...ek });

  it("her durumda iki taraf için de tek cümledir", () => {
    for (const durum of DURUMLAR) {
      for (const ben of ["alici", "saglayici"] as const) {
        for (const numune of [true, false]) {
          expect(cumle(durum, { ben, numune }), durum).toMatch(/^[^.]+\.$/);
        }
      }
    }
  });

  it("sıranın kimde olduğunu söyler", () => {
    expect(cumle("kapora_gonderildi")).toBe(
      "Sıra üreticide: kaporayı aldığını onaylaması bekleniyor.",
    );
    expect(cumle("kapora_gonderildi", { ben: "saglayici" })).toMatch(/^Sıra sizde: /);
    expect(cumle("kapora_gonderildi", { tur: "toptan_alim" })).toMatch(/^Sıra toptancıda: /);
    expect(cumle("anlasildi", { ben: "saglayici" })).toMatch(/^Sıra alıcıda: /);
  });

  it("numune yoksa kapora onayından sonra üretimi bekler", () => {
    expect(cumle("kapora_onaylandi")).toContain("numuneyi göndermesi");
    expect(cumle("kapora_onaylandi", { numune: false })).toContain("üretime başlaması");
  });
});

describe("olay ve eylem metinleri", () => {
  it("geri dönüş, varılan durumun adıyla değil kendi adıyla yazılır", () => {
    expect(olayAdi(null, "anlasildi")).toBe("Anlaşıldı");
    expect(olayAdi("kapora_gonderildi", "anlasildi")).toBe("Kaporanın ulaşmadığı bildirildi");
    expect(olayAdi("numune_gonderildi", "kapora_onaylandi")).toBe("Numunede düzeltme istendi");
    expect(olayAdi("kapora_gonderildi", "kapora_onaylandi")).toBe("Kapora onaylandı");
    expect(olayAdi("itirazda", "uretimde")).toMatch(/kaldığı adımdan sürüyor/);
    expect(olayAdi("itirazda", "iptal")).toMatch(/iptal edildi/);
    expect(olayAdi("itirazda", "tamamlandi")).toMatch(/tamamlandı sayıldı/);
  });

  it("gerekçe isteyen her eylemin açıklama alanı vardır", () => {
    for (const eylem of EYLEMLER) {
      if (eylem === "kapora_gonder" || !gerekceGerekli(eylem)) continue;
      expect(eylemMetni(eylem, { tur: "uretim_talebi", ben: "alici" }).aciklama, eylem).toBeTruthy();
    }
  });

  it("açıklamanın sahibini yazar", () => {
    expect(aciklamaBasligi("alici", "uretim_talebi", "alici")).toBe("Açıklamanız");
    expect(aciklamaBasligi(null, "uretim_talebi", "alici")).toBe("Yöneticinin kararı");
    expect(aciklamaBasligi("saglayici", "toptan_alim", "alici")).toBe("Toptancının açıklaması");
  });
});

describe("liste imleci", () => {
  const imlec = { zaman: "2026-12-21T10:00:00.123456+00:00", id: "3f0c2a4e-0000-4000-8000-000000000001" };

  it("bölümü taşır ve geri okunur", () => {
    for (const bolum of ["bekleyen", "diger"] as const) {
      expect(listeImleciOku(listeImleciYaz({ bolum, imlec }))).toEqual({ bolum, imlec });
    }
  });

  it.each([undefined, "", "b_", "x_2026", `${imlec.zaman}_${imlec.id}`, ["b_1"]])(
    "bozuk imleci yok sayar: %j",
    (deger) => {
      expect(listeImleciOku(deger)).toBeNull();
    },
  );
});
