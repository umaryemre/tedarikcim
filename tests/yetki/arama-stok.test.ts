import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { akisSayfasi, type AkisSecenekleri } from "@/lib/gonderi/akis";
import { KATALOG_SAYFA_BOYU, katalogSayfasi } from "@/lib/stok/katalog";
import {
  firmaAc,
  hesapAc,
  hesaplariSil,
  rolVer,
  sunucu,
  ziyaretci,
  type Hesap,
  type Istemci,
} from "./yardimci";

const admin = sunucu();
// Örnek verideki ilanlarla karışmasın diye her çalıştırmada benzersiz sözcük.
const IZ = `iz${randomUUID().slice(0, 8)}`;

let alici: Hesap;
let dogrulanmis: Hesap;
let dogrulanmamis: Hesap;
let yonetici: Hesap;
let toptanci: Hesap;
let baskaToptanci: Hesap;
let kategoriler: string[];

beforeAll(async () => {
  [alici, dogrulanmis, dogrulanmamis, yonetici, toptanci, baskaToptanci] = await Promise.all([
    hesapAc("alici"),
    hesapAc("uretici"),
    hesapAc("uretici"),
    hesapAc("alici"),
    hesapAc("toptanci"),
    hesapAc("toptanci"),
  ]);
  await rolVer(yonetici.id, "yonetici");
  await firmaAc(dogrulanmis.id, true);
  await firmaAc(dogrulanmamis.id, false);
  await firmaAc(toptanci.id, true, "Test Toptan A.Ş.");
  const { data, error } = await admin.from("kategoriler").select("id").order("sira").limit(2);
  if (error) throw error;
  kategoriler = data.map(({ id }) => id);
});

afterAll(hesaplariSil);

type YeniIlan = {
  baslik: string;
  sahip_id?: string;
  aciklama?: string;
  tur?: "uretim_talebi" | "toptan_alim" | "stok_ilani";
  kategori_id?: string;
  gorunurluk?: "herkes" | "dogrulanmis";
  durum?: "yayinda" | "kapandi" | "kaldirildi";
};

async function ilanlarAc(ilanlar: YeniIlan[]): Promise<string[]> {
  const { data, error } = await admin
    .from("gonderiler")
    .insert(
      ilanlar.map((ilan) => ({
        sahip_id: alici.id,
        tur: "uretim_talebi" as const,
        adet: 10,
        sehir: "Bursa",
        aciklama: "",
        kategori_id: kategoriler[0],
        gorunurluk: "herkes" as const,
        durum: "yayinda" as const,
        ...ilan,
      })),
    )
    .select("id");
  if (error) throw new Error(error.message);
  return data.map(({ id }) => id);
}

const ara = async (istemci: Istemci, ek: Partial<AkisSecenekleri>) => {
  const { gonderiler, toplam } = await akisSayfasi(istemci, { imlec: null, say: true, ...ek });
  return { basliklar: gonderiler.map(({ baslik }) => baslik).sort(), toplam };
};

describe("Türkçe arama", () => {
  const metinler: Record<string, YeniIlan> = {
    iplik: { baslik: `${IZ} İPLİK alımı` },
    isik: { baslik: `${IZ} IŞIK paneli`, aciklama: "Dış mekân için IP65 koruma, DIN 8062." },
    kil: { baslik: `${IZ} kıl fırça` },
    kilTopragi: { baslik: `${IZ} kil toprağı` },
    kagit: { baslik: `${IZ} kâğıt çanta`, aciklama: "Logolu TULUMLAR için" },
  };

  beforeAll(async () => {
    await ilanlarAc(Object.values(metinler));
  });

  it.each([
    ["iplik", ["iplik"]],
    ["İplik", ["iplik"]],
    ["İPLİK", ["iplik"]],
    // Ayrık yazım: i + birleşen nokta (bazı aygıtlardan yapıştırılan metin).
    ["I\u0307PLI\u0307K", ["iplik"]],
    ["ışık", ["isik"]],
    ["IŞIK", ["isik"]],
    ["ip65", ["isik"]],
    ["IP65", ["isik"]],
    ["din 8062", ["isik"]],
    ["kıl", ["kil"]],
    ["kil", ["kilTopragi"]],
    ["kağıt", ["kagit"]],
    ["KÂĞIT", ["kagit"]],
    ["tulum", ["kagit"]],
    ["ışık iplik", []],
    ["plik", []],
  ])("%j araması", async (aranan, beklenen) => {
    const { basliklar, toplam } = await ara(ziyaretci(), { ara: `${IZ} ${aranan}` });
    expect(basliklar).toEqual(beklenen.map((ad) => metinler[ad].baslik).sort());
    expect(toplam).toBe(beklenen.length);
  });

  it.each(["' | 'a", "a:* & !b", "%_%", "\\", "((", "');select 1;--", "😀", "ı".repeat(100)])(
    "özel karakter sorguyu bozmaz: %j",
    async (aranan) => {
      expect((await ara(ziyaretci(), { ara: `${IZ} ${aranan} yokboyle` })).basliklar).toEqual([]);
      await expect(ara(ziyaretci(), { ara: aranan })).resolves.toBeDefined();
    },
  );

  it("boşluksuz çok uzun sözcük içeren ilan da açılabilir", async () => {
    await expect(ilanlarAc([{ baslik: "Uzun sözcük", aciklama: "x".repeat(5000) }])).resolves.toHaveLength(1);
  });
});

describe("filtre ve görünürlük", () => {
  const iz = `${IZ}filtre`;
  const acik = `${iz} açık`;
  const gizli = `${iz} gizli`;
  const kapali = `${iz} kapalı`;
  const dogrulanmisIlan = `${iz} doğrulanmış firmadan`;

  beforeAll(async () => {
    await ilanlarAc([
      { baslik: acik },
      { baslik: gizli, gorunurluk: "dogrulanmis", tur: "toptan_alim" },
      { baslik: kapali, durum: "kapandi" },
      { baslik: `${iz} kaldırılmış`, durum: "kaldirildi" },
      {
        baslik: dogrulanmisIlan,
        sahip_id: toptanci.id,
        tur: "stok_ilani",
        kategori_id: kategoriler[1],
      },
      { baslik: `${iz} doğrulanmamış firmadan`, sahip_id: dogrulanmamis.id, tur: "stok_ilani" },
    ]);
  });

  it("kısıtlı ilan yetkisizin aramasında ve sayısında çıkmaz", async () => {
    for (const istemci of [ziyaretci(), dogrulanmamis.istemci, baskaToptanci.istemci]) {
      const { basliklar, toplam } = await ara(istemci, { ara: iz });
      expect(basliklar).not.toContain(gizli);
      expect(toplam).toBe(3);
      expect(await ara(istemci, { ara: gizli })).toEqual({ basliklar: [], toplam: 0 });
    }
    for (const istemci of [dogrulanmis.istemci, yonetici.istemci, alici.istemci]) {
      const { basliklar, toplam } = await ara(istemci, { ara: iz });
      expect(basliklar).toContain(gizli);
      expect(toplam).toBe(4);
    }
  });

  it("aramasız filtrede de kısıtlı ilan sayılmaz", async () => {
    const say = async (istemci: Istemci) =>
      (await ara(istemci, { tur: "toptan_alim", kategoriId: kategoriler[0] })).toplam!;
    expect((await say(dogrulanmis.istemci)) - (await say(dogrulanmamis.istemci))).toBeGreaterThanOrEqual(1);
    expect(await say(dogrulanmamis.istemci)).toBe(await say(ziyaretci()));
  });

  it("arama işlevleri doğrudan çağrılınca da gizli ya da kapalı ilanı vermez", async () => {
    const satirlar = await dogrulanmamis.istemci.rpc("gonderi_ara", { p_metin: iz });
    expect(satirlar.error).toBeNull();
    expect(satirlar.data).toHaveLength(3);
    const kimlikler = await ziyaretci().rpc("gonderi_ara_kimlikler", { p_metin: iz });
    expect(kimlikler.error).toBeNull();
    expect(kimlikler.data!.sort()).toEqual(satirlar.data!.map(({ id }) => id).sort());
    const bos = await ziyaretci().rpc("gonderi_ara", { p_metin: "---" });
    expect(bos.data).toEqual([]);
  });

  it("tür, kategori ve doğrulanmış firma filtreleri birlikte çalışır", async () => {
    const istemci = ziyaretci();
    expect((await ara(istemci, { ara: iz, tur: "uretim_talebi" })).basliklar).toEqual([acik]);
    expect((await ara(istemci, { ara: iz, tur: "stok_ilani" })).toplam).toBe(2);
    expect((await ara(istemci, { ara: iz, kategoriId: kategoriler[1] })).basliklar).toEqual([
      dogrulanmisIlan,
    ]);
    expect(await ara(istemci, { ara: iz, dogrulanmis: true })).toEqual({
      basliklar: [dogrulanmisIlan],
      toplam: 1,
    });
    const { gonderiler } = await akisSayfasi(istemci, { imlec: null, dogrulanmis: true });
    expect(gonderiler.length).toBeGreaterThan(0);
    expect(gonderiler.every(({ firma }) => firma?.dogrulandi)).toBe(true);
  });

  it("arama sonuçları sayfalanır; her ilan bir kez gelir", async () => {
    const sozcuk = `${IZ}sayfa`;
    const acilan = await ilanlarAc(
      Array.from({ length: 45 }, (_, sira) => ({ baslik: `${sozcuk} ${sira}` })),
    );
    const gorulen: string[] = [];
    let imlec: string | null = null;
    do {
      const sayfa = await akisSayfasi(ziyaretci(), { imlec: imlecOku(imlec), ara: sozcuk });
      gorulen.push(...sayfa.gonderiler.map(({ id }) => id));
      imlec = sayfa.sonraki;
    } while (imlec);
    expect(gorulen).toHaveLength(45);
    expect(gorulen.sort()).toEqual(acilan.sort());
  });
});

describe("stok kataloğu", () => {
  const urun = (ek: Record<string, unknown> = {}) => ({
    p_ad: "Test ürünü 5 L",
    p_aciklama: "",
    p_kategori_id: kategoriler[0],
    p_birim: "koli",
    p_stok_adedi: 250,
    p_kademeler: [
      { en_az_adet: 10, birim_fiyat_kurus: 5000 },
      { en_az_adet: 100, birim_fiyat_kurus: 4500 },
    ],
    ...ek,
  });
  const kademeleri = async (id: string) =>
    (
      await admin
        .from("fiyat_kademeleri")
        .select("en_az_adet, birim_fiyat_kurus")
        .eq("stok_urunu_id", id)
        .order("en_az_adet")
    ).data;
  async function ekle(ek: Record<string, unknown> = {}): Promise<string> {
    const { data, error } = await toptanci.istemci.rpc("stok_urunu_kaydet", urun(ek));
    if (error) throw new Error(error.message);
    return data;
  }

  it("toptancı ürünü kademeleriyle ekler ve düzenler", async () => {
    const id = await ekle();
    expect(await kademeleri(id)).toHaveLength(2);

    const yeni = [{ en_az_adet: 25, birim_fiyat_kurus: 4800 }];
    const { error } = await toptanci.istemci.rpc(
      "stok_urunu_kaydet",
      urun({ p_id: id, p_stok_adedi: 0, p_kademeler: yeni }),
    );
    expect(error).toBeNull();
    expect(await kademeleri(id)).toEqual(yeni);
    const { data } = await ziyaretci().from("stok_urunleri").select("stok_adedi").eq("id", id).single();
    expect(data?.stok_adedi).toBe(0);
  });

  it("alıcı, üretici ve oturumsuz ürün ekleyemez", async () => {
    for (const istemci of [alici.istemci, dogrulanmis.istemci, ziyaretci()]) {
      const { error } = await istemci.rpc("stok_urunu_kaydet", urun());
      expect(error?.code).toBe("42501");
    }
  });

  it("başka toptancı ürünün stokunu, fiyatını ve durumunu değiştiremez", async () => {
    const id = await ekle();
    const once = await kademeleri(id);
    const kayit = await baskaToptanci.istemci.rpc(
      "stok_urunu_kaydet",
      urun({ p_id: id, p_kademeler: [{ en_az_adet: 1, birim_fiyat_kurus: 1 }] }),
    );
    expect(kayit.error?.code).toBe("42501");
    for (const ek of [{ stok_adedi: 1 }, { aktif: false }]) {
      const { data } = await baskaToptanci.istemci.from("stok_urunleri").update(ek).eq("id", id).select("id");
      expect(data).toEqual([]);
    }
    const fiyat = await baskaToptanci.istemci
      .from("fiyat_kademeleri")
      .update({ birim_fiyat_kurus: 1 })
      .eq("stok_urunu_id", id)
      .select("id");
    expect(fiyat.data).toEqual([]);
    const silme = await baskaToptanci.istemci
      .from("fiyat_kademeleri")
      .delete()
      .eq("stok_urunu_id", id)
      .select("id");
    expect(silme.data).toEqual([]);
    expect(await kademeleri(id)).toEqual(once);
  });

  it("adet arttıkça artan fiyat hiçbir yoldan yazılamaz; ürün eski haliyle kalır", async () => {
    const id = await ekle();
    const once = await kademeleri(id);
    const artan = [
      { en_az_adet: 10, birim_fiyat_kurus: 4000 },
      { en_az_adet: 100, birim_fiyat_kurus: 4001 },
    ];
    const kayit = await toptanci.istemci.rpc("stok_urunu_kaydet", urun({ p_id: id, p_kademeler: artan }));
    expect(kayit.error?.message).toContain("fiyat_kademeleri_fiyat_artamaz");
    const dogrudan = await toptanci.istemci
      .from("fiyat_kademeleri")
      .insert({ stok_urunu_id: id, en_az_adet: 500, birim_fiyat_kurus: 4501 });
    expect(dogrudan.error?.code).toBe("23514");
    const guncelleme = await toptanci.istemci
      .from("fiyat_kademeleri")
      .update({ birim_fiyat_kurus: 4400 })
      .eq("stok_urunu_id", id)
      .eq("en_az_adet", 10);
    expect(guncelleme.error?.code).toBe("23514");
    expect(await kademeleri(id)).toEqual(once);
  });

  it("çakışan, eksik ya da fazla kademe reddedilir", async () => {
    const tekrar = { en_az_adet: 10, birim_fiyat_kurus: 5000 };
    const cok = Array.from({ length: 11 }, (_, sira) => ({ ...tekrar, en_az_adet: sira + 1 }));
    for (const [kademeler, kod] of [
      [[tekrar, tekrar], "23505"],
      [[], "23514"],
      [cok, "23514"],
      [[{ en_az_adet: 0, birim_fiyat_kurus: 1 }], "23514"],
    ] as const) {
      const { error } = await toptanci.istemci.rpc("stok_urunu_kaydet", urun({ p_kademeler: kademeler }));
      expect(error?.code).toBe(kod);
    }
  });

  it("görsel yolu yalnızca ürün sahibinin klasörünü gösterebilir", async () => {
    const yol = (kimlik: string) => `${kimlik}/${randomUUID()}.jpg`;
    await expect(ekle({ p_gorsel_yolu: yol(toptanci.id) })).resolves.toBeDefined();
    for (const kotu of [yol(alici.id), `${toptanci.id}/../x.jpg`, "https://kotu.example/a.jpg"]) {
      const { error } = await toptanci.istemci.rpc("stok_urunu_kaydet", urun({ p_gorsel_yolu: kotu }));
      expect(error?.code).toBe("23514");
    }
  });

  it("katalog sayfalanır; kaldırılan ürünü yalnızca sahibi kendi listesinde görür", async () => {
    const satirlar = Array.from({ length: KATALOG_SAYFA_BOYU + 5 }, (_, sira) => ({
      sahip_id: baskaToptanci.id,
      ad: `Sayfa ürünü ${sira}`,
      aktif: sira !== 0,
      // Aynı anda eklenmiş ürünler de yinelenmeden gelmeli.
      olusturulma: new Date(Date.UTC(2026, 0, 1, 0, sira % 3)).toISOString(),
    }));
    const { error } = await admin.from("stok_urunleri").insert(satirlar);
    expect(error).toBeNull();

    const gez = async (istemci: Istemci, pasifler: boolean) => {
      const gorulen: string[] = [];
      let imlec: string | null = null;
      do {
        const sayfa = await katalogSayfasi(istemci, {
          imlec: imlecOku(imlec),
          sahipId: baskaToptanci.id,
          pasifler,
        });
        gorulen.push(...sayfa.urunler.map(({ ad }) => ad));
        imlec = sayfa.sonraki;
      } while (imlec);
      expect(new Set(gorulen).size).toBe(gorulen.length);
      return gorulen;
    };
    expect(await gez(ziyaretci(), false)).toHaveLength(satirlar.length - 1);
    // Sorgu "kaldırılanlar da" dese bile RLS başkasına vermez.
    expect(await gez(ziyaretci(), true)).not.toContain("Sayfa ürünü 0");
    expect(await gez(toptanci.istemci, true)).not.toContain("Sayfa ürünü 0");
    expect(await gez(baskaToptanci.istemci, true)).toHaveLength(satirlar.length);
  });

  it("katalog satırı firma ve kademeyle tek sorguda gelir", async () => {
    await ekle();
    const { urunler } = await katalogSayfasi(ziyaretci(), { imlec: null, sahipId: toptanci.id });
    expect(urunler[0].firma).toEqual({ ad: "Test Toptan A.Ş.", dogrulandi: true });
    expect(urunler.every(({ kademeler }) => kademeler.length > 0)).toBe(true);
  });
});
