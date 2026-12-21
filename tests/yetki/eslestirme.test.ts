import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  firmaAc, hesapAc, hesaplariSil, ilanAc, rolVer, sunucu, ziyaretci, type Hesap,
} from "./yardimci";

/*
 * Benzerlik araması ve eşleştirme. Gerçek model kullanılmaz: kayıtlara elle, birbirine
 * dik ya da aynı yönde vektörler yazılır; sınanan şey veritabanı kurallarıdır.
 */

const admin = sunucu();
/** Örnek veride geçmeyen sözcük; testler birbirine ve örnek veriye karışmaz. */
const IZ = `zorp${randomUUID().slice(0, 6).replace(/\d/g, "k").replace("-", "")}`;

const eksen = (yon: number) =>
  JSON.stringify(Array.from({ length: 768 }, (_, i) => (i === yon ? 1 : 0)));
/** İki eksenin arası; ilk eksene benzerliği `oran`. */
const karisim = (yon: number, diger: number, oran: number) =>
  JSON.stringify(
    Array.from({ length: 768 }, (_, i) => (i === yon ? oran : i === diger ? Math.sqrt(1 - oran ** 2) : 0)),
  );

let alici: Hesap;
let uretici: Hesap;
let kisitli: Hesap;
let toptanci: Hesap;
let ureticiFirma: string;
let toptanciFirma: string;
let urunId: string;

async function kayitlar(sutun: "firma_id" | "stok_urunu_id" | "gonderi_id" | "parca_id", id: string) {
  const { data, error } = await admin.from("arama_kayitlari").select("id, tur, metin, vektor").eq(sutun, id);
  if (error) throw error;
  return data;
}

async function vektorVer(sutun: Parameters<typeof kayitlar>[0], id: string, vektor: string, metin?: string) {
  let sorgu = admin.from("arama_kayitlari").update({ vektor }).eq(sutun, id);
  if (metin) sorgu = sorgu.eq("metin", metin);
  const { data, error } = await sorgu.select("id");
  if (error || data.length === 0) throw new Error(`Vektör yazılamadı: ${error?.message}`);
}

async function parcaAc(gonderiId: string, ad: string): Promise<string> {
  const { data, error } = await admin
    .from("gonderi_parcalari").insert({ gonderi_id: gonderiId, ad, adet: 1 }).select("id").single();
  if (error) throw error;
  return data.id;
}

beforeAll(async () => {
  [alici, uretici, kisitli, toptanci] = await Promise.all([
    hesapAc("alici"), hesapAc("uretici"), hesapAc("uretici"), hesapAc("toptanci"),
  ]);
  ureticiFirma = await firmaAc(uretici.id, true, "Üretici Test");
  const kisitliFirma = await firmaAc(kisitli.id, false, "Doğrulanmamış Test");
  toptanciFirma = await firmaAc(toptanci.id, true, "Toptancı Test");
  for (const id of [ureticiFirma, kisitliFirma]) {
    const { error } = await admin.from("firmalar").update({
      aciklama: `${IZ} iskelet kaynatıyoruz. Ayda 500 adet üretiriz.`, yetenekler: ["Kalıp yapımı"],
    }).eq("id", id);
    if (error) throw error;
    await vektorVer("firma_id", id, eksen(1), `${IZ} iskelet kaynatıyoruz.`);
  }
  const { data, error } = await admin.from("stok_urunleri")
    .insert({ sahip_id: toptanci.id, ad: `${IZ} kablo` }).select("id").single();
  if (error) throw error;
  urunId = data.id;
  await vektorVer("stok_urunu_id", urunId, eksen(2));
});

afterAll(hesaplariSil);

const ara = (hesap: Hesap, girdi: Record<string, unknown>) =>
  hesap.istemci.rpc("firma_ara", { p_metin: "hiçbir şeye benzemeyen", ...girdi } as { p_metin: string });

describe("arama kayıtları", () => {
  it("tabloyu ve sunucu işlevlerini istemci kullanamaz", async () => {
    for (const istemci of [ziyaretci(), alici.istemci, uretici.istemci]) {
      expect((await istemci.from("arama_kayitlari").select("metin").limit(1)).error?.code).toBe("42501");
      expect((await istemci.from("arama_kayitlari").insert({ tur: "tanitim", firma_id: ureticiFirma, metin: "sahte" })).error?.code).toBe("42501");
      expect((await istemci.rpc("vektor_bekleyenler", { p_sinir: 5 })).error?.code).toBe("42501");
      expect((await istemci.rpc("vektorleri_yaz", { p_kayitlar: [] })).error?.code).toBe("42501");
    }
    expect((await ziyaretci().rpc("firma_ara", { p_metin: IZ })).error?.code).toBe("42501");
    expect((await ziyaretci().rpc("uygun_talepler")).error?.code).toBe("42501");
  });

  it("tanıtım cümlelere bölünür; değişmeyen cümlenin vektörü korunur", async () => {
    const hesap = await hesapAc("uretici");
    const firma = await firmaAc(hesap.id);
    const yaz = (aciklama: string, yetenekler: string[] = []) =>
      hesap.istemci.from("firmalar").update({ aciklama, yetenekler }).eq("id", firma);
    await yaz("Kapı üretiyoruz. Pencere üretiyoruz.\nAyda 1.500 adet.", ["Paketleme"]);
    expect((await kayitlar("firma_id", firma)).map(({ metin }) => metin).sort()).toEqual(
      ["Ayda 1.500 adet.", "Kapı üretiyoruz.", "Paketleme", "Pencere üretiyoruz."],
    );
    await vektorVer("firma_id", firma, eksen(9));
    expect((await yaz("Kapı üretiyoruz. Panjur üretiyoruz.")).error).toBeNull();
    const kalan = await kayitlar("firma_id", firma);
    expect(kalan.map(({ metin, vektor }) => [metin, vektor !== null]).sort()).toEqual([
      ["Kapı üretiyoruz.", true], ["Panjur üretiyoruz.", false],
    ]);
  });

  it("ilanın vektörü yalnızca metin değişince boşalır; başlık parçaları da yeniler", async () => {
    const ilan = await ilanAc(alici.id, { baslik: "Bahçe kapısı" });
    const parca = await parcaAc(ilan, "Menteşe");
    await vektorVer("gonderi_id", ilan, eksen(8));
    await vektorVer("parca_id", parca, eksen(8));
    const degistir = async (deger: { adet?: number; baslik?: string }) => {
      expect((await alici.istemci.from("gonderiler").update(deger).eq("id", ilan)).error).toBeNull();
      const [[a], [b]] = await Promise.all([kayitlar("gonderi_id", ilan), kayitlar("parca_id", parca)]);
      return [a, b];
    };
    expect((await degistir({ adet: 7 })).map(({ vektor }) => vektor !== null)).toEqual([true, true]);
    const [a, b] = await degistir({ baslik: "Garaj kapısı" });
    expect([a.vektor, b.vektor]).toEqual([null, null]);
    expect(b.metin).toBe("Menteşe. Ürün: Garaj kapısı");
  });

  it("hesap sürerken değişen metne eski vektör yazılmaz", async () => {
    const ilan = await ilanAc(alici.id, { baslik: "Eski başlık" });
    const [eski] = await kayitlar("gonderi_id", ilan);
    await admin.from("gonderiler").update({ baslik: "Yeni başlık" }).eq("id", ilan);
    const { data } = await admin.rpc("vektorleri_yaz", {
      p_kayitlar: [{ id: eski.id, metin: eski.metin, vektor: eksen(3) }],
    });
    expect(data).toBe(0);
    expect((await kayitlar("gonderi_id", ilan))[0].vektor).toBeNull();
  });

  it("stok ilanı talep sayılmaz", async () => {
    expect(await kayitlar("gonderi_id", await ilanAc(toptanci.id, { tur: "stok_ilani" }))).toEqual([]);
  });
});

describe("firma_ara", () => {
  it("vektörü yakın firmayı ve ürünü dayanağıyla bulur", async () => {
    const { data } = await ara(alici, { p_vektor: eksen(1) });
    const satir = data!.find(({ firma_id }) => firma_id === ureticiFirma);
    expect(satir).toMatchObject({ kaynak: "tanitim", eslesen: `${IZ} iskelet kaynatıyoruz.`, benzerlik: 1 });
    const urun = await ara(alici, { p_vektor: eksen(2) });
    expect(urun.data).toEqual([
      expect.objectContaining({ firma_id: toptanciFirma, stok_urunu_id: urunId, kaynak: "urun", eslesen: `${IZ} kablo` }),
    ]);
  });

  it("eşiğin altında kalan firmayı önermez, sonuç boş döner", async () => {
    expect((await ara(alici, { p_vektor: karisim(2, 700, 0.36) })).data).toHaveLength(1);
    expect((await ara(alici, { p_vektor: karisim(2, 700, 0.32) })).data).toEqual([]);
  });

  it("vektör yokken yalnızca sözcüklerle arar", async () => {
    const { data } = await ara(alici, { p_metin: `${IZ} iskeleti arıyorum` });
    expect(data!.map(({ firma_id }) => firma_id)).toContain(ureticiFirma);
    expect(data!.every(({ benzerlik }) => benzerlik === null)).toBe(true);
    expect((await ara(alici, { p_metin: "tamamenbilinmeyensozcuk" })).data).toEqual([]);
    // Arama işleçleri ve tırnak metin sayılır.
    expect((await ara(alici, { p_metin: `') | !!& ${IZ}:* '` })).error).toBeNull();
  });

  it("kendi firmasını, askıdaki firmayı ve katalogdan kalkan ürünü göstermez", async () => {
    const bulunan = async (hesap: Hesap, yon: number) =>
      (await ara(hesap, { p_vektor: eksen(yon) })).data!.map(({ firma_id }) => firma_id);
    expect(await bulunan(uretici, 1)).not.toContain(ureticiFirma);
    expect(await bulunan(alici, 1)).toContain(ureticiFirma);

    await admin.from("stok_urunleri").update({ aktif: false }).eq("id", urunId);
    expect(await bulunan(alici, 2)).toEqual([]);
    await admin.from("stok_urunleri").update({ aktif: true }).eq("id", urunId);

    const yonetici = await hesapAc(null);
    await rolVer(yonetici.id, "yonetici");
    const aski = (p_askida: boolean) => yonetici.istemci.rpc("hesap_askisi", {
      p_kullanici_id: uretici.id, p_askida, p_gerekce: "Test için askı kararı.",
    });
    expect((await aski(true)).error).toBeNull();
    expect(await bulunan(alici, 1)).not.toContain(ureticiFirma);
    expect((await aski(false)).error).toBeNull();
    expect(await bulunan(alici, 1)).toContain(ureticiFirma);
  });

  it("alıcının firması üretici diye önerilmez", async () => {
    const firma = await firmaAc(alici.id);
    await admin.from("firmalar").update({ aciklama: `${IZ} mağazası.` }).eq("id", firma);
    const { data } = await ara(uretici, { p_metin: IZ });
    expect(data!.map(({ firma_id }) => firma_id)).not.toContain(firma);
  });
});

describe("talep_onerileri", () => {
  it("her parçaya kendi firmasını önerir; uygun firma yoksa satırı boş döner", async () => {
    const ilan = await ilanAc(alici.id, { baslik: "Deneme masası" });
    const [iskelet, bilinmeyen, yeni] = [
      await parcaAc(ilan, "İskelet"), await parcaAc(ilan, "Bilinmeyen"), await parcaAc(ilan, "Yepyenibirsey"),
    ];
    await vektorVer("parca_id", iskelet, eksen(1));
    await vektorVer("parca_id", bilinmeyen, eksen(701));
    const { data } = await alici.istemci.rpc("talep_onerileri", { p_gonderi_id: ilan });
    const parcanin = (id: string) => data!.filter(({ parca_id }) => parca_id === id);
    expect(parcanin(iskelet).map(({ firma_id }) => firma_id)).toContain(ureticiFirma);
    expect(parcanin(bilinmeyen)).toEqual([expect.objectContaining({ hazir: true, firma_id: null })]);
    expect(parcanin(yeni)).toEqual([expect.objectContaining({ hazir: false, firma_id: null })]);
  });

  it("üretim talebine toptancı, toptan alıma üretici önerilmez", async () => {
    const oner = async (tur: "uretim_talebi" | "toptan_alim", yon: number) => {
      const ilan = await ilanAc(alici.id, { tur });
      await vektorVer("gonderi_id", ilan, eksen(yon));
      const { data } = await alici.istemci.rpc("talep_onerileri", { p_gonderi_id: ilan });
      return data!.map(({ firma_id }) => firma_id);
    };
    expect(await oner("toptan_alim", 2)).toEqual([toptanciFirma]);
    expect(await oner("uretim_talebi", 2)).toEqual([null]);
    expect(await oner("toptan_alim", 1)).toEqual([null]);
  });

  it("ilan sahibi olmayana, yöneticiye ve kapalı ilana satır dönmez", async () => {
    const ilan = await ilanAc(alici.id);
    const yonetici = await hesapAc(null);
    await rolVer(yonetici.id, "yonetici");
    for (const hesap of [uretici, toptanci, yonetici]) {
      expect((await hesap.istemci.rpc("talep_onerileri", { p_gonderi_id: ilan })).data).toEqual([]);
    }
    await admin.from("gonderiler").update({ durum: "kapandi" }).eq("id", ilan);
    expect((await alici.istemci.rpc("talep_onerileri", { p_gonderi_id: ilan })).data).toEqual([]);
  });
});

describe("uygun_talepler", () => {
  const uygun = async (hesap: Hesap) => {
    const { data, error } = await hesap.istemci.rpc("uygun_talepler", { p_sinir: 50 });
    if (error) throw error;
    return data;
  };
  const ilanlari = async (hesap: Hesap) => (await uygun(hesap)).map(({ gonderi_id }) => gonderi_id);

  it("gizli ilanı yalnızca doğrulanmış firmaya önerir; neden kullanıcının kendi metnidir", async () => {
    const [acik, gizli] = [
      await ilanAc(alici.id), await ilanAc(alici.id, { gorunurluk: "dogrulanmis" }),
    ];
    await vektorVer("gonderi_id", acik, eksen(1));
    await vektorVer("gonderi_id", gizli, eksen(1));
    expect(await ilanlari(uretici)).toEqual(expect.arrayContaining([acik, gizli]));
    const gorulen = await ilanlari(kisitli);
    expect(gorulen).toContain(acik);
    expect(gorulen).not.toContain(gizli);
    const satir = (await uygun(uretici)).find(({ gonderi_id }) => gonderi_id === acik);
    expect(satir).toMatchObject({ kaynak: "tanitim", benim: `${IZ} iskelet kaynatıyoruz.`, parca_adi: null });
  });

  it("parçası uyan talebi parçanın adıyla önerir; kapalı ve teklif verilmiş talep çıkmaz", async () => {
    const ilan = await ilanAc(alici.id);
    await vektorVer("parca_id", await parcaAc(ilan, "Taşıyıcı"), eksen(1));
    const satir = async () => (await uygun(uretici)).find(({ gonderi_id }) => gonderi_id === ilan);
    expect((await satir())?.parca_adi).toBe("Taşıyıcı");

    await admin.from("gonderiler").update({ durum: "kapandi" }).eq("id", ilan);
    expect(await satir()).toBeUndefined();
    await admin.from("gonderiler").update({ durum: "yayinda" }).eq("id", ilan);
    const { error } = await admin.from("teklifler").insert({
      gonderi_id: ilan, veren_id: uretici.id, birim_fiyat_kurus: 100, en_az_adet: 1, sure_gun: 5,
    });
    expect(error).toBeNull();
    expect(await satir()).toBeUndefined();
  });

  it("role uymayan ve kendi açtığı talep önerilmez; alıcıya hiçbir şey dönmez", async () => {
    const toptan = await ilanAc(alici.id, { tur: "toptan_alim" });
    await vektorVer("gonderi_id", toptan, eksen(1));
    expect(await ilanlari(uretici)).not.toContain(toptan);
    const kendi = await ilanAc(uretici.id);
    await vektorVer("gonderi_id", kendi, eksen(1));
    expect(await ilanlari(uretici)).not.toContain(kendi);
    expect(await ilanlari(alici)).toEqual([]);
  });
});
