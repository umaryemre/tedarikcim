import { describe, expect, it } from "vitest";
import { alanHatalari } from "@/lib/form/sonuc";
import { firmaOrtalamalari, ortalama, puanDurumu } from "./kurallar";
import { PUAN_SEMALARI } from "./sema";

describe("ortalama", () => {
  it("iki basamağa yuvarlar; değer yoksa null döner", () => {
    expect(ortalama([5, 4, 4])).toBe(4.33);
    expect(ortalama([5, 5, 4])).toBe(4.67);
    expect(ortalama([3])).toBe(3);
    expect(ortalama([])).toBeNull();
  });
});

describe("firma ortalamaları", () => {
  it("puan yoksa sayı sıfır, ölçütler null olur", () => {
    expect(firmaOrtalamalari([])).toEqual({
      puan_sayisi: 0,
      puan_ortalamasi: 0,
      kalite_ortalamasi: null,
      teslim_ortalamasi: null,
      iletisim_ortalamasi: null,
      odeme_ortalamasi: null,
    });
  });

  it("ölçüt, yalnızca onu taşıyan puanlardan hesaplanır", () => {
    // Hem alıcı hem üretici olan firma: iki siparişte satmış, birinde almış.
    expect(
      firmaOrtalamalari([
        { puan: 4.33, kalite: 5, zamaninda_teslim: 4, iletisim: 4, odeme: null },
        { puan: 2, kalite: 2, zamaninda_teslim: 1, iletisim: 3, odeme: null },
        { puan: 4.5, kalite: null, zamaninda_teslim: null, iletisim: 5, odeme: 4 },
      ]),
    ).toEqual({
      puan_sayisi: 3,
      puan_ortalamasi: 3.61,
      kalite_ortalamasi: 3.5,
      teslim_ortalamasi: 2.5,
      iletisim_ortalamasi: 4,
      odeme_ortalamasi: 4,
    });
  });
});

describe("puan durumu", () => {
  const simdi = new Date("2026-12-21T10:00:00Z");
  const ortak = { durum: "tamamlandi", puanBitis: "2026-12-22T10:00:00Z", verildi: false, simdi } as const;

  it("yalnızca tamamlanmış siparişte, süresi içinde, bir kez verilir", () => {
    expect(puanDurumu(ortak)).toBe("verilebilir");
    expect(puanDurumu({ ...ortak, verildi: true })).toBe("verildi");
    expect(puanDurumu({ ...ortak, puanBitis: "2026-12-21T10:00:00Z" })).toBe("suresi_doldu");
    for (const durum of ["teslim_edildi", "itirazda", "iptal"] as const) {
      expect(puanDurumu({ ...ortak, durum }), durum).toBe("kapali");
    }
  });
});

describe("puan şeması", () => {
  const anlasma_id = "3f0c2a4e-0000-4000-8000-000000000001";

  it("alıcı ve firma kendi ölçütlerini doldurur", () => {
    const alici = { anlasma_id, kalite: "5", zamaninda_teslim: "4", iletisim: "3" };
    expect(PUAN_SEMALARI.alici.parse(alici)).toEqual({
      anlasma_id,
      kalite: 5,
      zamaninda_teslim: 4,
      iletisim: 3,
      yorum: "",
    });
    const sonuc = PUAN_SEMALARI.saglayici.safeParse(alici);
    expect(alanHatalari(sonuc.error!)).toEqual({
      odeme: "Ödeme için 1 ile 5 arasında puan seçin.",
    });
  });

  it("aralık dışını ve uzun yorumu alan iletisiyle reddeder", () => {
    for (const odeme of ["0", "6", "4.5", ""]) {
      const { error } = PUAN_SEMALARI.saglayici.safeParse({ anlasma_id, odeme, iletisim: "3" });
      expect(alanHatalari(error!).odeme, odeme).toMatch(/1 ile 5/);
    }
    const { error } = PUAN_SEMALARI.saglayici.safeParse({
      anlasma_id,
      odeme: "1",
      iletisim: "3",
      yorum: "a".repeat(1001),
    });
    expect(alanHatalari(error!).yorum).toMatch(/En fazla 1000/);
  });
});
