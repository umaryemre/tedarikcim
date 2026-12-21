import { describe, expect, it } from "vitest";
import {
  anlasmaTamam,
  eksikTutarlar,
  gecerliDurum,
  gunEkle,
  kabulEngeli,
  kapanacaklar,
  kapsamAcik,
  siralamaOku,
  teklifEngeli,
  teklifleriSirala,
  toplamMaliyet,
  type TeklifDurumu,
} from "./kurallar";

const BUGUN = "2026-12-21";

describe("toplamMaliyet", () => {
  it("birim fiyat × adet + kalıp + numune", () => {
    const teklif = { birim_fiyat_kurus: 4250, kalip_maliyeti_kurus: 150000, numune_ucreti_kurus: 25000 };
    expect(toplamMaliyet(teklif, 3000)).toBe(4250 * 3000 + 150000 + 25000);
  });

  it("belirtilmeyen tutar toplama girmez ve ayrıca bildirilir", () => {
    const teklif = {
      birim_fiyat_kurus: 100,
      kalip_maliyeti_kurus: null,
      numune_ucreti_kurus: null,
      numune: true,
    };
    expect(toplamMaliyet(teklif, 10)).toBe(1000);
    expect(eksikTutarlar(teklif)).toEqual(["kalıp maliyeti", "numune ücreti"]);
    expect(eksikTutarlar({ ...teklif, kalip_maliyeti_kurus: 0, numune: false })).toEqual([]);
  });
});

describe("teklifEngeli", () => {
  const talep = { sahip_id: "alici", tur: "uretim_talebi", durum: "yayinda" } as const;
  const kisi = (kullaniciId: string, ...roller: ("alici" | "uretici" | "toptanci" | "yonetici")[]) => ({
    kullaniciId,
    roller,
  });

  it("üretim talebine üretici, toptan alıma toptancı teklif verir", () => {
    const toptan = { ...talep, tur: "toptan_alim" } as const;
    expect(teklifEngeli(talep, kisi("u", "uretici"))).toBeNull();
    expect(teklifEngeli(talep, kisi("t", "toptanci"))).toBe("rol");
    expect(teklifEngeli(toptan, kisi("t", "toptanci"))).toBeNull();
    expect(teklifEngeli(toptan, kisi("u", "uretici"))).toBe("rol");
    expect(teklifEngeli(talep, kisi("y", "yonetici", "alici"))).toBe("rol");
  });

  it("kimse kendi talebine teklif veremez", () => {
    expect(teklifEngeli(talep, kisi("alici", "alici", "uretici"))).toBe("kendi_ilani");
  });

  it("stok ilanı, kapalı ilan ve oturumsuz ziyaretçi", () => {
    expect(teklifEngeli({ ...talep, tur: "stok_ilani" }, kisi("t", "toptanci"))).toBe("teklif_alinmaz");
    expect(teklifEngeli({ ...talep, durum: "kapandi" }, kisi("u", "uretici"))).toBe("kapali");
    expect(teklifEngeli(talep, null)).toBe("oturum");
  });
});

describe("kabul kuralları", () => {
  const teklif = (durum: TeklifDurumu = "beklemede", parca_id: string | null = null) => ({
    durum,
    parca_id,
    gecerlilik_tarihi: BUGUN,
  });

  it("son geçerlilik günü dahil kabul edilir, ertesi gün edilemez", () => {
    expect(kabulEngeli(teklif(), [], BUGUN)).toBeNull();
    expect(kabulEngeli(teklif(), [], gunEkle(BUGUN, 1))).toBe("suresi_doldu");
    expect(gecerliDurum(teklif("ret"), gunEkle(BUGUN, 1))).toBe("ret");
  });

  it.each(["kabul", "ret", "geri_cekildi"] as const)("%s durumundaki teklif kabul edilemez", (durum) => {
    expect(kabulEngeli(teklif(durum), [], BUGUN)).toBe("karar_verilmis");
  });

  it("anlaşma yapılan kapsam yeniden kabul edilemez", () => {
    expect(kapsamAcik([], null)).toBe(true);
    expect(kapsamAcik(["a"], null)).toBe(false);
    expect(kapsamAcik(["a"], "a")).toBe(false);
    expect(kapsamAcik(["a"], "b")).toBe(true);
    expect(kapsamAcik([null], "b")).toBe(false);
    expect(kabulEngeli(teklif("beklemede", "a"), ["a"], BUGUN)).toBe("kapsam_kapali");
  });

  it("ilan, tamamı ya da bütün parçaları anlaşılınca tamamlanır", () => {
    const parcalar = [{ id: "a" }, { id: "b" }];
    expect(anlasmaTamam([], [])).toBe(false);
    expect(anlasmaTamam([null], parcalar)).toBe(true);
    expect(anlasmaTamam(["a"], parcalar)).toBe(false);
    expect(anlasmaTamam(["b", "a"], parcalar)).toBe(true);
  });

  it("tamamı kabul edilince hepsi, parça kabul edilince aynı parçanınkiler kapanır", () => {
    const liste = [
      { id: "1", ...teklif() },
      { id: "2", ...teklif() },
      { id: "3", ...teklif("beklemede", "a") },
      { id: "4", ...teklif("beklemede", "a") },
      { id: "5", ...teklif("beklemede", "b") },
      { id: "6", ...teklif("ret", "a") },
    ];
    const kimlikler = (sira: number) => kapanacaklar(liste, liste[sira]).map(({ id }) => id);
    expect(kimlikler(0)).toEqual(["2", "3", "4", "5"]);
    expect(kimlikler(2)).toEqual(["4"]);
  });
});

describe("sıralama", () => {
  const satir = (ad: string, birim: number, kalip: number | null, sure: number, ek = {}) => ({
    ad,
    birim_fiyat_kurus: birim,
    kalip_maliyeti_kurus: kalip,
    numune_ucreti_kurus: null,
    sure_gun: sure,
    durum: "beklemede" as TeklifDurumu,
    gecerlilik_tarihi: BUGUN,
    olusturulma: "2026-12-01T00:00:00+00:00",
    ...ek,
  });
  const liste = [
    satir("ucuz-kalipli", 100, 100000, 30),
    satir("pahali", 150, 0, 10),
    satir("orta", 120, null, 20),
    satir("reddedilen", 1, 0, 1, { durum: "ret" }),
    satir("suresi-gecen", 1, 0, 1, { gecerlilik_tarihi: "2026-12-01" }),
  ];
  const sira = (olcut: Parameters<typeof teklifleriSirala>[2]) =>
    teklifleriSirala(liste, 1000, olcut, BUGUN).map(({ ad }) => ad);

  it("seçilen ölçüte göre küçükten büyüğe; kapanan teklifler sonda", () => {
    expect(sira("toplam")).toEqual(["orta", "pahali", "ucuz-kalipli", "suresi-gecen", "reddedilen"]);
    expect(sira("sure").slice(0, 3)).toEqual(["pahali", "orta", "ucuz-kalipli"]);
    expect(sira("fiyat").slice(0, 3)).toEqual(["ucuz-kalipli", "orta", "pahali"]);
  });

  it("bilinmeyen sıralama toplam maliyete döner", () => {
    expect(siralamaOku("sure")).toBe("sure");
    expect(siralamaOku("id;drop")).toBe("toplam");
    expect(siralamaOku(["sure"])).toBe("toplam");
  });
});
