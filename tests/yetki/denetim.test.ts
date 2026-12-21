import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { gunYaz } from "@/lib/bicim";
import { kisitIletisi } from "@/lib/etiketler";
import {
  anlasmaKur,
  firmaAc,
  hesapAc,
  hesaplariSil,
  ilanAc,
  rolVer,
  sunucu,
  ziyaretci,
  type AnlasmaKurulumu,
  type Hesap,
  type Istemci,
} from "./yardimci";

/*
 * Faz 13 denetiminde bulunan açıkların testleri (docs/TEST_RAPORU.md) ve kimlik
 * değiştirerek başkasının kaydına erişme denemeleri.
 */
const admin = sunucu();
const PDF = new TextEncoder().encode("%PDF-1.4\n%örnek\n");
const GEREKCE = "Ürün yanıltıcı bilgi içeriyor.";
const bugun = gunYaz(new Date());

const teklifSatiri = (gonderi_id: string, veren_id: string, ek: object = {}) => ({
  gonderi_id,
  veren_id,
  birim_fiyat_kurus: 10000,
  en_az_adet: 100,
  sure_gun: 20,
  ...ek,
});
async function teklifVer(hesap: Hesap, gonderiId: string, ek: object = {}) {
  const { data } = await hesap.istemci
    .from("teklifler")
    .insert(teklifSatiri(gonderiId, hesap.id, ek))
    .select("id, guncellenme, kapora_orani")
    .single()
    .throwOnError();
  return data;
}
const kabulEt = (hesap: Hesap, teklif: { id: string; guncellenme: string }) =>
  hesap.istemci.rpc("teklif_kabul", { p_teklif_id: teklif.id, p_surum: teklif.guncellenme });
async function urunAc(sahip: Hesap, ad = "Denetim ürünü") {
  const { data } = await sahip.istemci
    .rpc("stok_urunu_kaydet", {
      p_ad: ad,
      p_aciklama: "",
      p_kategori_id: (await admin.from("kategoriler").select("id").limit(1).single()).data!.id,
      p_birim: "adet",
      p_stok_adedi: 10,
      p_kademeler: [{ en_az_adet: 1, birim_fiyat_kurus: 100 }],
    })
    .throwOnError();
  return data as string;
}

let alici: Hesap;
let uretici: Hesap;
let toptanci: Hesap;
let yonetici: Hesap;
let k: AnlasmaKurulumu;
const dosyalar: [string, string][] = [];

beforeAll(async () => {
  [alici, uretici, toptanci, yonetici, k] = await Promise.all([
    hesapAc("alici"),
    hesapAc("uretici"),
    hesapAc("toptanci"),
    hesapAc("alici"),
    anlasmaKur(),
  ]);
  await rolVer(yonetici.id, "yonetici");
  await firmaAc(uretici.id);
});
afterAll(async () => {
  for (const [depo, yol] of dosyalar) await admin.storage.from(depo).remove([yol]);
  await hesaplariSil();
});

describe("kimlik değiştirerek erişim", () => {
  let hedef: Record<string, string>;

  beforeAll(async () => {
    const yol = `${k.alici.id}/${k.anlasmaId}/${randomUUID()}.pdf`;
    dosyalar.push(["dekontlar", yol]);
    await k.alici.istemci.storage.from("dekontlar").upload(yol, PDF, { contentType: "application/pdf" });
    const sohbet = await k.alici.istemci.rpc("sohbet_ac", { p_teklif_id: k.teklifId }).throwOnError();
    const mesaj = await k.alici.istemci
      .from("mesajlar")
      .insert({ id: randomUUID(), sohbet_id: sohbet.data as string, gonderen_id: k.alici.id, icerik: "Merhaba" })
      .select("id")
      .single()
      .throwOnError();
    const { data: anlasma } = await admin.from("anlasmalar").select("guncellenme").eq("id", k.anlasmaId).single();
    await k.alici.istemci
      .rpc("kapora_gonder", {
        p_anlasma_id: k.anlasmaId,
        p_surum: anlasma!.guncellenme,
        p_gonderim_tarihi: bugun,
        p_dekont_yolu: yol,
      })
      .throwOnError();
    hedef = { yol, sohbet: sohbet.data as string, mesaj: mesaj.data.id };
  });

  it("üçüncü kişi kimliği bilse de teklif, anlaşma, kapora, sohbet ve mesajı okuyamaz", async () => {
    const satirlar = [
      ["teklifler", "id", k.teklifId],
      ["anlasmalar", "id", k.anlasmaId],
      ["anlasma_olaylari", "anlasma_id", k.anlasmaId],
      ["kapora_kayitlari", "anlasma_id", k.anlasmaId],
      ["sohbetler", "id", hedef.sohbet],
      ["mesajlar", "id", hedef.mesaj],
    ] as const;
    const oku = (istemci: Istemci, [tablo, sutun, deger]: (typeof satirlar)[number]) =>
      istemci.from(tablo).select("id").eq(sutun as "id", deger);
    for (const satir of satirlar) {
      expect((await oku(k.alici.istemci, satir)).data?.length, `${satir[0]}: sahibi`).toBeGreaterThan(0);
      for (const hesap of [k.disari, toptanci]) {
        expect((await oku(hesap.istemci, satir)).data, satir[0]).toEqual([]);
      }
      expect((await oku(ziyaretci(), satir)).error?.code, satir[0]).toBe("42501");
    }
    // Yönetici de yazışmayı doğrudan okuyamaz.
    expect((await oku(yonetici.istemci, satirlar[5])).data).toEqual([]);
  });

  it("üçüncü kişi başkasının dekontunu açamaz ve onun adına işlem yapamaz", async () => {
    for (const istemci of [k.disari.istemci, toptanci.istemci, ziyaretci()]) {
      expect((await istemci.storage.from("dekontlar").createSignedUrl(hedef.yol, 60)).data).toBeNull();
      expect((await istemci.storage.from("dekontlar").list(`${k.alici.id}/${k.anlasmaId}`)).data ?? []).toEqual([]);
    }
    const { istemci, id } = k.disari;
    const mesaj = { id: randomUUID(), sohbet_id: hedef.sohbet, icerik: "Sızma" };
    expect((await istemci.from("mesajlar").insert({ ...mesaj, gonderen_id: id })).error?.code).toBe("42501");
    expect((await istemci.from("mesajlar").insert({ ...mesaj, gonderen_id: k.alici.id })).error?.code).toBe("42501");
    expect((await istemci.rpc("sohbet_ac", { p_teklif_id: k.teklifId })).error?.code).toBe("42501");
    const { data: surum } = await admin.from("anlasmalar").select("guncellenme").eq("id", k.anlasmaId).single();
    const ilerlet = await istemci.rpc("anlasma_ilerlet", {
      p_anlasma_id: k.anlasmaId,
      p_yeni: "kapora_onaylandi",
      p_surum: surum!.guncellenme,
    });
    expect(ilerlet.error?.code).toBe("42501");
  });
});

describe("enjeksiyon", () => {
  const METINLER = [
    "'; drop table public.gonderiler; --",
    "') or 1=1 --",
    "a' | !b & (c <-> d):*",
    "%_\\",
    "$(touch /tmp/x) `id` ; rm -rf /",
    "<script>alert(1)</script>",
  ];

  it.each(METINLER)("arama metni sorgu olarak yorumlanmaz: %s", async (metin) => {
    for (const istemci of [ziyaretci(), alici.istemci]) {
      const { error, data } = await istemci.rpc("gonderi_ara", { p_metin: metin }).limit(5);
      expect(error).toBeNull();
      expect(Array.isArray(data)).toBe(true);
    }
    expect((await alici.istemci.rpc("firma_ara", { p_metin: metin })).error).toBeNull();
    const kisi = await yonetici.istemci.rpc("kullanici_ara", { p_metin: metin });
    expect(kisi.error).toBeNull();
    expect(kisi.data).toEqual([]);
  });

  it("betik içeren başlık olduğu gibi saklanır, çalıştırılmaz ya da silinmez", async () => {
    const baslik = `<img src=x onerror="alert(1)"> kutu`;
    const id = await ilanAc(alici.id, { baslik });
    const { data } = await ziyaretci().from("gonderiler").select("baslik").eq("id", id).single();
    expect(data?.baslik).toBe(baslik);
  });
});

describe("uzun metinle işlemci tüketme", () => {
  it("sınırı aşan mesaj gizleme çalışmadan, hemen reddedilir", async () => {
    const basla = performance.now();
    const { error } = await uretici.istemci
      .from("mesajlar")
      .insert({ id: randomUUID(), sohbet_id: randomUUID(), gonderen_id: uretici.id, icerik: "5 ".repeat(100_000) });
    expect(kisitIletisi(error!.message)).toBe("Mesaj 1 ile 2000 karakter arasında olmalıdır.");
    // Düzeltmeden önce 8 saniyelik sorgu süresi sınırına kadar sürüyordu.
    expect(performance.now() - basla).toBeLessThan(2000);
  });

  it("sınırı aşan puan yorumu da hemen reddedilir", async () => {
    await admin.from("anlasmalar").update({ durum: "tamamlandi" }).eq("id", k.anlasmaId).throwOnError();
    const basla = performance.now();
    const { error } = await k.alici.istemci.from("puanlar").insert({
      anlasma_id: k.anlasmaId,
      puanlayan_id: k.alici.id,
      puanlanan_id: k.saglayici.id,
      puan: 5,
      yorum: "5 ".repeat(100_000),
    });
    expect(error?.message).toContain("puanlar_yorum_uzunluk");
    expect(performance.now() - basla).toBeLessThan(2000);
  });
});

describe("doğrudan yazmada hız ve boyut sınırı", () => {
  it("teklif verip geri çekerek bildirim yağdırılamaz; kalan süre bildirilir", async () => {
    const hesap = await hesapAc("uretici");
    const ilan = await ilanAc(alici.id);
    await admin.from("hiz_sinirlari").delete().like("anahtar", "yazma:teklif:%");
    const kodlar: (string | undefined)[] = [];
    let ayrinti: string | null = null;
    for (let i = 0; i < 62; i++) {
      const { error } = await hesap.istemci.from("teklifler").insert(teklifSatiri(ilan, hesap.id));
      kodlar.push(error?.code);
      if (error) ayrinti = error.details;
      else await hesap.istemci.from("teklifler").update({ durum: "geri_cekildi" }).eq("veren_id", hesap.id).eq("durum", "beklemede");
    }
    expect(kodlar.slice(0, 60).every((kod) => kod === undefined)).toBe(true);
    expect(kodlar.slice(60)).toEqual(["PT429", "PT429"]);
    expect(Number(ayrinti)).toBeGreaterThan(3000);
    expect(Number(ayrinti)).toBeLessThanOrEqual(3600);
  });

  it("ilan sınırı, açılan ilanlar silinerek aşılamaz", async () => {
    const hesap = await hesapAc("alici");
    const ekle = () =>
      hesap.istemci
        .from("gonderiler")
        .insert({ sahip_id: hesap.id, tur: "uretim_talebi", baslik: "Sınır denemesi", adet: 1, sehir: "Bursa" });
    for (let i = 0; i < 20; i++) expect((await ekle()).error).toBeNull();
    await hesap.istemci.from("gonderiler").delete().eq("sahip_id", hesap.id);
    expect((await ekle()).error?.code).toBe("PT429");
  });

  it("rol değişimiyle işlem kaydı şişirilemez", async () => {
    const hesap = await hesapAc("alici");
    let reddedilen: string | undefined;
    for (let i = 0; i < 20 && !reddedilen; i++) {
      const ekle = await hesap.istemci.from("kullanici_rolleri").insert({ kullanici_id: hesap.id, rol: "uretici" });
      const sil = await hesap.istemci.from("kullanici_rolleri").delete().eq("kullanici_id", hesap.id).eq("rol", "uretici");
      reddedilen = ekle.error?.code ?? sil.error?.code;
    }
    expect(reddedilen).toBe("PT429");
    const { count } = await admin.from("islem_kaydi").select("id", { count: "exact", head: true }).eq("yapan_id", hesap.id);
    expect(count).toBeLessThanOrEqual(30);
  });

  it("sayaç ve bekleme işlevi istemciye kapalıdır; sunucuya kalan saniyeyi verir", async () => {
    const p = { p_anahtar: `test:${randomUUID()}`, p_sinir: 1, p_saniye: 60 };
    for (const istemci of [ziyaretci(), alici.istemci]) {
      expect((await istemci.rpc("hiz_siniri_bekle", p)).error?.code).toBe("42501");
    }
    expect((await admin.rpc("hiz_siniri_bekle", p)).data).toBe(0);
    const { data } = await admin.rpc("hiz_siniri_bekle", p);
    expect(data).toBeGreaterThan(50);
    expect(data).toBeLessThanOrEqual(60);
    await admin.from("hiz_sinirlari").delete().eq("anahtar", p.p_anahtar);
  });

  it("bir ilana en çok 20 parça, bir ürüne en çok 10 kademe yazılır", async () => {
    const ilan = await ilanAc(alici.id);
    const parcalar = (n: number, bas = 0) =>
      Array.from({ length: n }, (_, i) => ({ gonderi_id: ilan, ad: `Parça ${bas + i}`, adet: 1 }));
    expect((await alici.istemci.from("gonderi_parcalari").insert(parcalar(20))).error).toBeNull();
    const fazla = await alici.istemci.from("gonderi_parcalari").insert(parcalar(1, 20));
    expect(kisitIletisi(fazla.error!.message)).toBe("Bir talebe en fazla 20 parça eklenebilir.");

    const urun = await urunAc(toptanci);
    const kademe = await toptanci.istemci
      .from("fiyat_kademeleri")
      .insert(Array.from({ length: 10 }, (_, i) => ({ stok_urunu_id: urun, en_az_adet: i + 2, birim_fiyat_kurus: 100 })));
    expect(kademe.error?.message).toContain("fiyat_kademeleri_sayi");
  });

  it("firmaya sınırsız uzunlukta yetenek yazılamaz", async () => {
    const yaz = (yetenekler: string[]) =>
      uretici.istemci.from("firmalar").update({ yetenekler }).eq("sahip_id", uretici.id);
    expect((await yaz(["x".repeat(1_000_000)])).error?.message).toContain("firmalar_yetenek_uzunluk");
    expect((await yaz(["Seri üretim"])).error).toBeNull();
  });

  it("bir hesap depolara saatte en çok 30 dosya yükler; başkasını etkilemez", async () => {
    const yukle = (hesap: Hesap) => {
      const yol = `${hesap.id}/${randomUUID()}.pdf`;
      dosyalar.push(["vergi-levhalari", yol]);
      return hesap.istemci.storage.from("vergi-levhalari").upload(yol, PDF, { contentType: "application/pdf" });
    };
    const hesap = await hesapAc("uretici");
    for (let i = 0; i < 30; i++) expect((await yukle(hesap)).error).toBeNull();
    expect((await yukle(hesap)).error).not.toBeNull();
    expect((await yukle(uretici)).error).toBeNull();
  });
});

describe("dekont", () => {
  it("yüklenmemiş dosyanın yolu kapora kaydına yazılamaz; durum değişmez", async () => {
    const yeni = await anlasmaKur();
    const oku = async () =>
      (await admin.from("anlasmalar").select("durum, guncellenme").eq("id", yeni.anlasmaId).single()).data!;
    const yol = `${yeni.alici.id}/${yeni.anlasmaId}/${randomUUID()}.pdf`;
    const gonder = async () =>
      yeni.alici.istemci.rpc("kapora_gonder", {
        p_anlasma_id: yeni.anlasmaId,
        p_surum: (await oku()).guncellenme,
        p_gonderim_tarihi: bugun,
        p_dekont_yolu: yol,
      });
    expect(kisitIletisi((await gonder()).error!.message)).toContain("Dekont dosyası yüklenememiş");
    expect((await oku()).durum).toBe("anlasildi");

    dosyalar.push(["dekontlar", yol]);
    await yeni.alici.istemci.storage.from("dekontlar").upload(yol, PDF, { contentType: "application/pdf" });
    expect((await gonder()).error).toBeNull();
    expect((await oku()).durum).toBe("kapora_gonderildi");
  });
});

describe("teklifli talep", () => {
  it("iptal edilen anlaşmadan sonra adet yeniden değişir; süren anlaşmada değişmez", async () => {
    const ilan = await ilanAc(alici.id);
    const teklif = await teklifVer(uretici, ilan);
    const { data: anlasmaId } = await kabulEt(alici, teklif).throwOnError();
    const adet = () => alici.istemci.from("gonderiler").update({ adet: 900 }).eq("id", ilan).select("adet");
    expect((await adet()).error?.message).toContain("gonderiler_teklifli_adet");

    const { data: anlasma } = await admin.from("anlasmalar").select("guncellenme").eq("id", anlasmaId!).single();
    await alici.istemci
      .rpc("anlasma_ilerlet", {
        p_anlasma_id: anlasmaId!,
        p_yeni: "iptal",
        p_surum: anlasma!.guncellenme,
        p_aciklama: "Başka firmayla çalışacağız.",
      })
      .throwOnError();
    expect((await adet()).data).toEqual([{ adet: 900 }]);
  });

  it("bekleyen teklif varken açıklama ve parçalar değişmez; teklif çekilince değişir", async () => {
    const ilan = await ilanAc(alici.id, { aciklama: "St37 sac." });
    const parca = await admin
      .from("gonderi_parcalari")
      .insert({ gonderi_id: ilan, ad: "Gövde", adet: 5 })
      .select("id")
      .single();
    const teklif = await teklifVer(uretici, ilan);
    const { istemci } = alici;
    const aciklama = () => istemci.from("gonderiler").update({ aciklama: "304 paslanmaz." }).eq("id", ilan);
    const denemeler = () => [
      istemci.from("gonderi_parcalari").update({ adet: 50 }).eq("id", parca.data!.id),
      istemci.from("gonderi_parcalari").insert({ gonderi_id: ilan, ad: "Ek parça", adet: 1 }),
      istemci.from("gonderi_parcalari").delete().eq("id", parca.data!.id),
    ];
    expect((await aciklama()).error?.message).toContain("gonderiler_teklifli_icerik");
    for (const deneme of denemeler()) {
      expect((await deneme).error?.message).toContain("gonderi_parcalari_teklifli_icerik");
    }
    await uretici.istemci.from("teklifler").update({ durum: "geri_cekildi" }).eq("id", teklif.id).throwOnError();
    expect((await aciklama()).error).toBeNull();
    for (const deneme of denemeler()) expect((await deneme).error).toBeNull();
  });

  it("kapora oranı teklifle sabitlenir; firma sonradan yükseltemez, elle yazamaz", async () => {
    const oran = (kapora_orani: number) =>
      admin.from("firmalar").update({ kapora_orani }).eq("sahip_id", uretici.id).throwOnError();
    await oran(10);
    const ilan = await ilanAc(alici.id);
    const teklif = await teklifVer(uretici, ilan);
    expect(teklif.kapora_orani).toBe(10);
    await oran(50);
    const elle = await uretici.istemci.from("teklifler").update({ kapora_orani: 50 } as object).eq("id", teklif.id);
    expect(elle.error?.code).toBe("42501");
    const { data: anlasmaId } = await kabulEt(alici, teklif).throwOnError();
    const { data } = await admin.from("anlasmalar").select("kapora_orani").eq("id", anlasmaId!).single();
    expect(data?.kapora_orani).toBe(10);
  });

  it("üzerinden yazışılmış ilan silinemez", async () => {
    const ilan = await ilanAc(alici.id);
    const teklif = await teklifVer(uretici, ilan);
    const { data: sohbet } = await uretici.istemci.rpc("sohbet_ac", { p_teklif_id: teklif.id }).throwOnError();
    await uretici.istemci
      .from("mesajlar")
      .insert({ id: randomUUID(), sohbet_id: sohbet as string, gonderen_id: uretici.id, icerik: "Numune hazır." })
      .throwOnError();
    expect((await alici.istemci.from("gonderiler").delete().eq("id", ilan)).error?.code).toBe("42501");
  });
});

describe("yönetici tek bir ürünü kaldırır", () => {
  const kaldir = (hesap: { istemci: Istemci }, p_urun_id: string, p_gerekce = GEREKCE) =>
    hesap.istemci.rpc("urun_kaldir", { p_urun_id, p_gerekce });

  it("yönetici olmayan kaldıramaz, gerekçe zorunludur", async () => {
    const urun = await urunAc(toptanci);
    for (const hesap of [toptanci, alici, { istemci: ziyaretci() }]) {
      expect((await kaldir(hesap, urun)).error?.code).toBe("42501");
    }
    expect((await kaldir(yonetici, urun, "kısa")).error?.code).toBe("AN003");
    expect((await kaldir(yonetici, randomUUID())).error?.code).toBe("YN001");
  });

  it("ürün gizlenir, sahibi geri koyamaz; bildirim ve işlem kaydı yazılır, diğer ürün kalır", async () => {
    const [urun, diger] = [await urunAc(toptanci, "Kaldırılacak ürün"), await urunAc(toptanci, "Kalacak ürün")];
    expect((await kaldir(yonetici, urun)).error).toBeNull();
    expect((await kaldir(yonetici, urun)).error?.code).toBe("YN001");

    const { data: gorunen } = await ziyaretci().from("stok_urunleri").select("id").in("id", [urun, diger]);
    expect(gorunen).toEqual([{ id: diger }]);
    const { data: sahibi } = await toptanci.istemci
      .from("stok_urunleri")
      .select("aktif, kaldirma_gerekcesi")
      .eq("id", urun)
      .single();
    expect(sahibi).toEqual({ aktif: false, kaldirma_gerekcesi: GEREKCE });

    for (const degisiklik of [{ aktif: true }, { ad: "Yeni ad" }]) {
      const { data } = await toptanci.istemci.from("stok_urunleri").update(degisiklik).eq("id", urun).select("id");
      expect(data).toEqual([]);
    }
    expect((await toptanci.istemci.from("stok_urunleri").delete().eq("id", urun).select("id")).data).toEqual([]);
    const izinsiz = await toptanci.istemci.from("stok_urunleri").update({ kaldirilma: null } as object).eq("id", urun);
    expect(izinsiz.error?.code).toBe("42501");

    const { data: bildirim } = await toptanci.istemci
      .from("bildirimler")
      .select("tur, govde, baglanti")
      .eq("tur", "urun_kaldirildi");
    expect(bildirim).toEqual([{ tur: "urun_kaldirildi", govde: GEREKCE, baglanti: `/stok/${urun}` }]);
    const { data: kayit } = await admin.from("islem_kaydi").select("eylem, yapan_id, gerekce").eq("hedef_id", urun);
    expect(kayit).toEqual([{ eylem: "urun_kaldirildi", yapan_id: yonetici.id, gerekce: GEREKCE }]);
  });
});

describe("bilgi sızıntısı", () => {
  it("firma_ara, sahibinin gizli rolünü ele vermez", async () => {
    const hesap = await hesapAc("alici");
    const ad = `gizlirol${randomUUID().slice(0, 8)}`;
    const firma = await firmaAc(hesap.id, false, "Gizli Rol Ltd.");
    await admin.from("firmalar").update({ aciklama: `${ad} üretimi yapıyoruz.` }).eq("id", firma).throwOnError();
    const ara = (p_roller: ("alici" | "uretici")[]) =>
      uretici.istemci.rpc("firma_ara", { p_metin: ad, p_roller }).throwOnError();
    expect((await ara(["alici"])).data).toEqual([]);
    await rolVer(hesap.id, "uretici");
    expect((await ara(["uretici"])).data).toHaveLength(1);
    expect((await ara(["alici"])).data).toEqual([]);
  });

  it("görsel deposu listelenemez; görsel adresiyle açılır", async () => {
    const yol = `${toptanci.id}/${randomUUID()}.png`;
    dosyalar.push(["urun-gorselleri", yol]);
    await admin.storage.from("urun-gorselleri").upload(yol, new Uint8Array([0x89, 0x50, 0x4e, 0x47]), { contentType: "image/png" });
    for (const istemci of [ziyaretci(), alici.istemci]) {
      expect((await istemci.storage.from("urun-gorselleri").list(toptanci.id)).data ?? []).toEqual([]);
    }
    const adres = ziyaretci().storage.from("urun-gorselleri").getPublicUrl(yol).data.publicUrl;
    expect((await fetch(adres)).status).toBe(200);
  });
});
