import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { kayitListesi } from "@/lib/islem-kaydi/liste";
import { EYLEMLER } from "@/lib/islem-kaydi/metin";
import { akisSayfasi } from "@/lib/gonderi/akis";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { kullaniciListesi, sikayetListesi, yonetimOzeti } from "@/lib/yonetim/liste";
import {
  anlasmaKur,
  firmaAc,
  hesapAc,
  hesaplariSil,
  ilanAc,
  rolVer,
  sunucu,
  ziyaretci,
  type Hesap,
  type Istemci,
} from "./yardimci";

const GEREKCE = "İlan yanıltıcı bilgi içeriyor.";
const FILTRESIZ = { kisi: "", eylem: "", baslangic: "", bitis: "" } as const;
const admin = sunucu();

const kaldir = (hesap: { istemci: Istemci }, id: string, gerekce = GEREKCE) =>
  hesap.istemci.rpc("ilan_kaldir", { p_gonderi_id: id, p_gerekce: gerekce });
const aski = (hesap: { istemci: Istemci }, id: string, askida: boolean, gerekce = GEREKCE) =>
  hesap.istemci.rpc("hesap_askisi", { p_kullanici_id: id, p_askida: askida, p_gerekce: gerekce });
const sikayetEt = (hesap: Hesap, gonderiId: string, ek: object = {}) =>
  hesap.istemci
    .from("ilan_sikayetleri")
    .insert({ gonderi_id: gonderiId, sikayet_eden_id: hesap.id, neden: "yaniltici", ...ek });

async function kayitlar(hedefId: string) {
  const { data, error } = await admin
    .from("islem_kaydi")
    .select("yapan_id, eylem, gerekce, olusturulma")
    .eq("hedef_id", hedefId)
    .order("olusturulma");
  if (error) throw error;
  return data;
}

async function bildirimler(kullaniciId: string) {
  const { data } = await admin
    .from("bildirimler")
    .select("tur, govde, baglanti")
    .eq("kullanici_id", kullaniciId)
    .order("olusturulma");
  return data!;
}

let yonetici: Hesap;
let digerYonetici: Hesap;
let alici: Hesap;
let uretici: Hesap;
let toptanci: Hesap;

beforeAll(async () => {
  [yonetici, digerYonetici, alici, uretici, toptanci] = await Promise.all([
    hesapAc(null, { ad_soyad: "Yönetici Sınama" }),
    hesapAc(null),
    hesapAc("alici"),
    hesapAc("uretici"),
    hesapAc("toptanci"),
  ]);
  await Promise.all([rolVer(yonetici.id, "yonetici"), rolVer(digerYonetici.id, "yonetici")]);
  await firmaAc(uretici.id, true);
});

afterAll(hesaplariSil);

describe("yönetici olmayanın erişimi", () => {
  it("hiçbir yönetici işlevini çağıramaz", async () => {
    const ilan = await ilanAc(alici.id);
    const cagrilar = (istemci: Istemci) => [
      istemci.rpc("yonetim_ozeti"),
      istemci.rpc("kullanici_ara", { p_metin: "test" }),
      istemci.rpc("ilan_kaldir", { p_gonderi_id: ilan, p_gerekce: GEREKCE }),
      istemci.rpc("sikayetleri_yersiz_bul", {
        p_gonderi_id: ilan,
        p_son: new Date().toISOString(),
        p_gerekce: GEREKCE,
      }),
      istemci.rpc("hesap_askisi", { p_kullanici_id: uretici.id, p_askida: true, p_gerekce: GEREKCE }),
    ];
    for (const istemci of [alici.istemci, uretici.istemci, toptanci.istemci, ziyaretci()]) {
      for (const { error } of await Promise.all(cagrilar(istemci))) expect(error?.code).toBe("42501");
    }
    // Çağıranın yetkisiyle okur: hata değil, boş liste ya da yetki hatası verir.
    expect((await alici.istemci.rpc("islem_kaydi_ara", { p_kisi: "yönetici" })).data ?? []).toEqual([]);
    expect((await ziyaretci().rpc("islem_kaydi_ara", { p_kisi: "yönetici" })).error?.code).toBe("42501");
    expect(await kayitlar(ilan)).toEqual([]);
    expect(await kayitlar(uretici.id)).toMatchObject([{ eylem: "rol_eklendi" }]);
  });

  it("denetim işlevini yalnızca sunucu çağırır", async () => {
    for (const istemci of [yonetici.istemci, ziyaretci()]) {
      expect((await istemci.rpc("askida_eksik_tablolar")).error?.code).toBe("42501");
    }
  });

  it("işlem kaydını, kullanıcıları ve başkasının şikâyetini okuyamaz", async () => {
    const ilan = await ilanAc(alici.id);
    expect((await sikayetEt(toptanci, ilan)).error).toBeNull();
    expect((await kayitListesi(uretici.istemci, { filtre: FILTRESIZ, imlec: null })).kayitlar).toEqual([]);
    // İlan sahibi de kimin şikâyet ettiğini öğrenemez.
    for (const hesap of [alici, uretici]) {
      expect((await sikayetListesi(hesap.istemci, { bolum: "yeni", imlec: null })).sikayetler).toEqual([]);
      const { kullanicilar } = await kullaniciListesi(hesap.istemci, {
        filtre: { ara: "", askida: false },
        imlec: null,
      });
      expect(kullanicilar.map(({ id }) => id)).toEqual([hesap.id]);
    }
    expect((await ziyaretci().from("ilan_sikayetleri").select("id")).error?.code).toBe("42501");
    expect((await sikayetListesi(toptanci.istemci, { bolum: "yeni", imlec: null })).sikayetler).toHaveLength(1);
  });

  it("askı ve kaldırma sütunlarını kendisi yazamaz", async () => {
    const ilan = await ilanAc(alici.id);
    const denemeler = await Promise.all([
      alici.istemci.from("profiller").update({ askiya_alinma: null }).eq("id", alici.id),
      alici.istemci.from("gonderiler").update({ sahip_askida: false }).eq("id", ilan),
      alici.istemci.from("gonderiler").update({ kaldirma_gerekcesi: "x" }).eq("id", ilan),
      alici.istemci.from("ilan_sikayetleri").update({ durum: "yersiz" }).eq("gonderi_id", ilan),
      yonetici.istemci.from("ilan_sikayetleri").delete().eq("gonderi_id", ilan),
    ]);
    for (const { error } of denemeler) expect(error?.code).toBe("42501");
  });
});

describe("ilan şikâyeti", () => {
  it("yalnızca görülen, yayındaki ve başkasına ait ilan şikâyet edilir", async () => {
    const [acik, kisitli, kapali] = await Promise.all([
      ilanAc(alici.id),
      ilanAc(alici.id, { gorunurluk: "dogrulanmis" }),
      ilanAc(alici.id, { durum: "kapandi" }),
    ]);
    expect((await sikayetEt(alici, acik)).error?.code).toBe("42501");
    expect((await sikayetEt(toptanci, kisitli)).error?.code).toBe("42501");
    expect((await sikayetEt(toptanci, kapali)).error?.code).toBe("42501");
    // Başkası adına ve kararı önceden yazılmış şikâyet olmaz.
    expect((await sikayetEt(toptanci, acik, { sikayet_eden_id: uretici.id })).error?.code).toBe("42501");
    expect((await sikayetEt(toptanci, acik, { durum: "hakli" })).error?.code).toBe("42501");
    expect((await sikayetEt(toptanci, acik, { neden: "diger", aciklama: "kısa" })).error?.code).toBe("23514");

    expect((await sikayetEt(uretici, kisitli)).error).toBeNull();
    expect((await sikayetEt(toptanci, acik)).error).toBeNull();
    expect((await sikayetEt(toptanci, acik)).error?.code).toBe("23505");
  });

  it("saatte 10 şikâyetle sınırlıdır", async () => {
    const [eden, sahip] = await Promise.all([hesapAc("uretici"), hesapAc("alici")]);
    const ilanlar = await Promise.all(Array.from({ length: 11 }, () => ilanAc(sahip.id)));
    for (const ilan of ilanlar.slice(0, 10)) expect((await sikayetEt(eden, ilan)).error).toBeNull();
    expect((await sikayetEt(eden, ilanlar[10])).error?.code).toBe("PT429");
  });

  it("yersiz bulunan şikâyet kapanır, ilan yayında kalır, sonradan gelen açık kalır", async () => {
    const ilan = await ilanAc(alici.id);
    await sikayetEt(uretici, ilan);
    const { data: ilk } = await admin
      .from("ilan_sikayetleri").select("olusturulma").eq("gonderi_id", ilan).single();
    await sikayetEt(toptanci, ilan);
    const karar = () =>
      yonetici.istemci.rpc("sikayetleri_yersiz_bul", {
        p_gonderi_id: ilan, p_son: ilk!.olusturulma, p_gerekce: "İlan kurallara uyuyor.",
      });
    expect((await karar()).error).toBeNull();
    // Aynı karar ikinci kez verilemez.
    expect((await karar()).error?.code).toBe("YN001");

    const { data } = await admin
      .from("ilan_sikayetleri").select("sikayet_eden_id, durum, karar_veren_id").eq("gonderi_id", ilan);
    expect(data).toHaveLength(2);
    expect(data).toContainEqual({ sikayet_eden_id: uretici.id, durum: "yersiz", karar_veren_id: yonetici.id });
    expect(data).toContainEqual({ sikayet_eden_id: toptanci.id, durum: "yeni", karar_veren_id: null });
    expect((await ziyaretci().from("gonderiler").select("id").eq("id", ilan)).data).toHaveLength(1);
    expect(await kayitlar(ilan)).toMatchObject([
      { yapan_id: yonetici.id, eylem: "sikayet_yersiz", gerekce: "İlan kurallara uyuyor." },
    ]);
    expect(await bildirimler(uretici.id)).toContainEqual({
      tur: "sikayet_yersiz", govde: "İlan kurallara uyuyor.", baglanti: `/gonderi/${ilan}`,
    });
  });
});

describe("ilanı kaldırma", () => {
  it("ilan akıştan, aramadan ve doğrudan bağlantıdan kalkar; karar kayda geçer", async () => {
    const sozcuk = `kaldirma${randomUUID().slice(0, 8)}`;
    const ilan = await ilanAc(alici.id, { baslik: `Test ${sozcuk}` });
    await sikayetEt(toptanci, ilan);
    const { data: teklif, error } = await uretici.istemci
      .from("teklifler")
      .insert({ gonderi_id: ilan, veren_id: uretici.id, birim_fiyat_kurus: 1000, en_az_adet: 1, sure_gun: 5 })
      .select("id")
      .single();
    expect(error).toBeNull();
    const gorunurler = [uretici.istemci, toptanci.istemci, ziyaretci()];
    const gorur = async (istemci: Istemci) => ({
      baglanti: (await istemci.from("gonderiler").select("id").eq("id", ilan)).data!.length,
      akis: (await akisSayfasi(istemci, { imlec: null })).gonderiler.filter(({ id }) => id === ilan).length,
      arama: (await akisSayfasi(istemci, { imlec: null, ara: sozcuk })).gonderiler.length,
    });
    for (const istemci of gorunurler) expect(await gorur(istemci)).toEqual({ baglanti: 1, akis: 1, arama: 1 });

    expect((await kaldir(yonetici, ilan, "  kısa  ")).error?.code).toBe("AN003");
    expect((await kaldir(yonetici, randomUUID())).error?.code).toBe("YN001");
    expect((await kaldir(yonetici, ilan)).error).toBeNull();
    expect((await kaldir(yonetici, ilan)).error?.code).toBe("YN001");

    for (const istemci of gorunurler) expect(await gorur(istemci)).toEqual({ baglanti: 0, akis: 0, arama: 0 });
    // Yöneticinin akışında da yoktur; sahibi gerekçesiyle görür.
    expect(await gorur(yonetici.istemci)).toEqual({ baglanti: 1, akis: 0, arama: 0 });
    const { data: sahibin } = await alici.istemci
      .from("gonderiler").select("durum, kaldirma_gerekcesi").eq("id", ilan);
    expect(sahibin).toEqual([{ durum: "kaldirildi", kaldirma_gerekcesi: GEREKCE }]);

    const [kayit, ...fazla] = await kayitlar(ilan);
    expect(fazla).toEqual([]);
    expect(kayit).toMatchObject({ yapan_id: yonetici.id, eylem: "ilan_kaldirildi", gerekce: GEREKCE });
    expect(Date.now() - Date.parse(kayit.olusturulma)).toBeLessThan(60_000);

    const { data: kapanan } = await admin.from("teklifler").select("durum, ret_nedeni").eq("id", teklif!.id).single();
    expect(kapanan).toEqual({ durum: "ret", ret_nedeni: "İlan yönetici tarafından yayından kaldırıldı." });
    expect(await bildirimler(alici.id)).toContainEqual({
      tur: "ilan_kaldirildi", govde: GEREKCE, baglanti: `/gonderi/${ilan}`,
    });
    expect((await bildirimler(toptanci.id)).map(({ tur }) => tur)).toContain("sikayet_hakli");
  });

  it("sahibi kaldırılan ilanı yeniden açamaz ve silemez", async () => {
    const ilan = await ilanAc(alici.id);
    await kaldir(yonetici, ilan);
    await alici.istemci.from("gonderiler").update({ durum: "yayinda" }).eq("id", ilan);
    await alici.istemci.from("gonderiler").delete().eq("id", ilan);
    // Parçası da değişmez.
    expect(
      (await alici.istemci.from("gonderi_parcalari").insert({ gonderi_id: ilan, ad: "Yeni parça", adet: 1 })).error?.code,
    ).toBe("42501");
    const { data } = await admin.from("gonderiler").select("durum").eq("id", ilan);
    expect(data).toEqual([{ durum: "kaldirildi" }]);
    // Şikâyet edilmiş ilan da silinmez; şikâyetleri birlikte giderdi.
    const acik = await ilanAc(alici.id);
    expect((await sikayetEt(toptanci, acik)).error).toBeNull();
    expect((await alici.istemci.from("gonderiler").delete().eq("id", acik)).error?.code).toBe("42501");
  });

  it("yönetici kayda geçmeyen yoldan ilan, ürün ya da kategori değiştiremez", async () => {
    const ilan = await ilanAc(alici.id);
    await yonetici.istemci.from("gonderiler").update({ durum: "kaldirildi" }).eq("id", ilan);
    await yonetici.istemci.from("gonderiler").delete().eq("id", ilan);
    expect((await admin.from("gonderiler").select("durum").eq("id", ilan)).data).toEqual([{ durum: "yayinda" }]);
    const { data: urun } = await admin
      .from("stok_urunleri").insert({ sahip_id: toptanci.id, ad: "Silinmeyecek ürün" }).select("id").single();
    await yonetici.istemci.from("stok_urunleri").delete().eq("id", urun!.id);
    expect((await admin.from("stok_urunleri").select("id").eq("id", urun!.id)).data).toHaveLength(1);
    expect((await yonetici.istemci.from("kategoriler").insert({ ad: "Yeni", slug: "yeni" })).error?.code).toBe("42501");
  });
});

describe("kayda geçmeyen yollar", () => {
  it("yönetici rolleri doğrudan değiştiremez", async () => {
    const ekle = await yonetici.istemci
      .from("kullanici_rolleri").insert({ kullanici_id: uretici.id, rol: "yonetici" });
    expect(ekle.error?.code).toBe("42501");
    const sil = await yonetici.istemci
      .from("kullanici_rolleri").delete().eq("kullanici_id", digerYonetici.id).select();
    expect(sil.data).toEqual([]);
  });

  it("siparişi durdurmayan itiraza yazılan karar da kayda geçer", async () => {
    const k = await anlasmaKur();
    const { data: itiraz } = await admin
      .from("itirazlar")
      .insert({ anlasma_id: k.anlasmaId, acan_id: k.alici.id, gerekce: "Ürünler eksik geldi." })
      .select("id").single();
    const { error } = await yonetici.istemci.from("itirazlar").update({ karar: GEREKCE }).eq("id", itiraz!.id);
    expect(error).toBeNull();
    expect(await kayitlar(itiraz!.id)).toMatchObject([
      { yapan_id: yonetici.id, eylem: "itiraz_karari", gerekce: GEREKCE },
    ]);
  });

  it("aynı anda gelen kaldırma ve şikâyet, bekleyen şikâyet bırakmaz", async () => {
    const [bir, iki] = await Promise.all([hesapAc("uretici"), hesapAc("toptanci")]);
    for (let i = 0; i < 8; i++) {
      const ilan = await ilanAc(alici.id);
      await Promise.all([sikayetEt(bir, ilan), kaldir(yonetici, ilan), sikayetEt(iki, ilan)]);
      const { data } = await admin
        .from("ilan_sikayetleri").select("id").eq("gonderi_id", ilan).eq("durum", "yeni");
      expect(data).toEqual([]);
    }
  });

  it("aynı anda gelen askı ve kaldırma kilitlenmez", async () => {
    const sahip = await hesapAc("alici");
    for (let i = 0; i < 8; i++) {
      const ilan = await ilanAc(sahip.id);
      const sonuclar = await Promise.all([kaldir(digerYonetici, ilan), aski(yonetici, sahip.id, i % 2 === 0)]);
      expect(sonuclar.map(({ error }) => error)).toEqual([null, null]);
    }
  });
});

describe("hesap askısı", () => {
  it("istemcinin yazabildiği her tabloda askı engeli vardır", async () => {
    const { data, error } = await admin.rpc("askida_eksik_tablolar");
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("kendini ve başka yöneticiyi askıya alamaz; gerekçe zorunludur", async () => {
    expect((await aski(yonetici, yonetici.id, true)).error?.code).toBe("42501");
    expect((await aski(yonetici, digerYonetici.id, true)).error?.code).toBe("42501");
    expect((await aski(yonetici, uretici.id, true, "kısa")).error?.code).toBe("AN003");
    expect((await aski(yonetici, uretici.id, false)).error?.code).toBe("YN001");
    expect((await aski(yonetici, randomUUID(), true)).error?.code).toBe("YN001");
  });

  it("askıdaki kullanıcının açık oturumu hiçbir şey yazamaz, kayıtlarını okur", async () => {
    // Üreticinin oturumu askıdan önce açılmıştır ve yenilenmez.
    const k = await anlasmaKur();
    const kisi = k.saglayici;
    const ilan = await ilanAc(alici.id);
    expect((await aski(yonetici, kisi.id, true)).error).toBeNull();

    const { istemci } = kisi;
    const teklif = { gonderi_id: ilan, veren_id: kisi.id, birim_fiyat_kurus: 1000, en_az_adet: 1, sure_gun: 5 };
    const denemeler = {
      profil: istemci.from("profiller").update({ ad_soyad: "Yeni Ad" }).eq("id", kisi.id),
      rolEkle: istemci.from("kullanici_rolleri").insert({ kullanici_id: kisi.id, rol: "alici" }),
      rolSil: istemci.from("kullanici_rolleri").delete().eq("kullanici_id", kisi.id),
      firma: istemci.from("firmalar").update({ sehir: "İzmir" }).eq("sahip_id", kisi.id),
      teklif: istemci.from("teklifler").insert(teklif),
      sikayet: sikayetEt(kisi, ilan),
      sohbet: istemci.rpc("sohbet_ac", { p_teklif_id: k.teklifId }),
      itiraz: istemci.rpc("itiraz_ac", {
        p_anlasma_id: k.anlasmaId,
        p_surum: new Date().toISOString(),
        p_neden: "diger",
        p_aciklama: "Askıdayken itiraz denemesi",
      }),
      bildirim: istemci.from("bildirimler").update({ okundu: true }).eq("kullanici_id", kisi.id),
    };
    for (const [ad, deneme] of Object.entries(denemeler)) {
      const { error } = await deneme;
      // itiraz_ac, yazmadan önceki sıra ve sürüm denetiminde de durabilir.
      expect(ad === "itiraz" ? ["AH001", "AN001", "AN002"] : ["AH001"], ad).toContain(error?.code);
    }
    const dosya = await istemci.storage
      .from("vergi-levhalari")
      .upload(`${kisi.id}/${randomUUID()}.pdf`, new Blob(["%PDF-1.4"], { type: "application/pdf" }));
    expect(dosya.error).not.toBeNull();

    expect((await istemci.from("anlasmalar").select("id").eq("id", k.anlasmaId)).data).toHaveLength(1);
    const { data: profil } = await istemci.from("profiller").select("ad_soyad, aski_gerekcesi").single();
    expect(profil).toEqual({ ad_soyad: "Test Kullanıcısı", aski_gerekcesi: GEREKCE });

    // Yeniden açılınca aynı oturum çalışır.
    expect((await aski(yonetici, kisi.id, false, "Belgeler tamamlandı.")).error).toBeNull();
    expect((await istemci.from("profiller").update({ ad_soyad: "Yeni Ad" }).eq("id", kisi.id)).error).toBeNull();
    expect((await kayitlar(kisi.id)).filter(({ eylem }) => eylem.startsWith("hesap"))).toMatchObject([
      { yapan_id: yonetici.id, eylem: "hesap_askiya_alindi", gerekce: GEREKCE },
      { yapan_id: yonetici.id, eylem: "hesap_acildi", gerekce: "Belgeler tamamlandı." },
    ]);
    expect((await bildirimler(kisi.id)).slice(-2)).toEqual([
      { tur: "hesap_askida", govde: GEREKCE, baglanti: "/profil" },
      { tur: "hesap_acildi", govde: "Belgeler tamamlandı.", baglanti: "/profil" },
    ]);
  });

  it("sipariş işlevi de askıdaki kullanıcıyı durdurur", async () => {
    const k = await anlasmaKur();
    await admin.from("anlasmalar").update({ durum: "kapora_gonderildi" }).eq("id", k.anlasmaId);
    const { data } = await admin.from("anlasmalar").select("guncellenme").eq("id", k.anlasmaId).single();
    await aski(yonetici, k.saglayici.id, true);
    const { error } = await k.saglayici.istemci.rpc("anlasma_ilerlet", {
      p_anlasma_id: k.anlasmaId, p_yeni: "kapora_onaylandi", p_surum: data!.guncellenme,
    });
    expect(error?.code).toBe("AH001");
  });

  it("askıdaki hesabın ilanı ve ürünü gizlenir, açılınca geri gelir", async () => {
    const [sahip, sozcuk] = [await hesapAc("toptanci"), `aski${randomUUID().slice(0, 8)}`];
    const ilan = await ilanAc(sahip.id, { tur: "stok_ilani", baslik: `Test ${sozcuk}` });
    const { data: urun } = await admin
      .from("stok_urunleri").insert({ sahip_id: sahip.id, ad: "Askı ürünü" }).select("id").single();
    const gorunen = async (istemci: Istemci) => [
      (await istemci.from("gonderiler").select("id").eq("id", ilan)).data!.length,
      (await istemci.rpc("gonderi_ara_kimlikler", { p_metin: sozcuk })).data!.length,
      (await istemci.from("stok_urunleri").select("id").eq("id", urun!.id)).data!.length,
    ];
    await aski(yonetici, sahip.id, true);
    for (const istemci of [ziyaretci(), alici.istemci, uretici.istemci]) {
      expect(await gorunen(istemci)).toEqual([0, 0, 0]);
    }
    expect(await gorunen(sahip.istemci)).toEqual([1, 1, 1]);
    expect(await gorunen(yonetici.istemci)).toEqual([1, 1, 1]);
    // Askıdayken sunucu yoluyla açılan ilan da gizli doğar.
    const sonraki = await ilanAc(sahip.id, { tur: "stok_ilani" });
    expect((await ziyaretci().from("gonderiler").select("id").eq("id", sonraki)).data).toEqual([]);

    await aski(yonetici, sahip.id, false);
    expect(await gorunen(ziyaretci())).toEqual([1, 1, 1]);
  });

  it("askıdaki firmanın teklifi kabul edilemez", async () => {
    const firma = await hesapAc("uretici");
    const ilan = await ilanAc(alici.id);
    const { data: teklif } = await admin
      .from("teklifler")
      .insert({ gonderi_id: ilan, veren_id: firma.id, birim_fiyat_kurus: 1000, en_az_adet: 1, sure_gun: 5 })
      .select("id, guncellenme").single();
    await aski(yonetici, firma.id, true);
    const kabul = () =>
      alici.istemci.rpc("teklif_kabul", { p_teklif_id: teklif!.id, p_surum: teklif!.guncellenme });
    expect((await kabul()).error?.code).toBe("TK006");
    const { data } = await admin.from("teklifler").select("durum").eq("id", teklif!.id).single();
    expect(data).toEqual({ durum: "beklemede" });
    await aski(yonetici, firma.id, false);
    expect((await kabul()).error).toBeNull();
  });

  it("askıdaki kullanıcının ilanına eski teklif sahibi de yeni teklif veremez", async () => {
    const sahip = await hesapAc("alici");
    const ilan = await ilanAc(sahip.id);
    const { data: parcalar } = await admin
      .from("gonderi_parcalari")
      .insert([{ gonderi_id: ilan, ad: "Gövde", adet: 5 }, { gonderi_id: ilan, ad: "Kapak", adet: 5 }])
      .select("id");
    const ver = (parca: string) =>
      uretici.istemci.from("teklifler").insert({
        gonderi_id: ilan, parca_id: parca, veren_id: uretici.id, birim_fiyat_kurus: 1000, en_az_adet: 1, sure_gun: 5,
      });
    expect((await ver(parcalar![0].id)).error).toBeNull();
    await aski(yonetici, sahip.id, true);
    expect((await ver(parcalar![1].id)).error?.code).toBe("42501");
  });

  it("yöneticilik askıda geçmez", async () => {
    const eski = await hesapAc("alici");
    await aski(yonetici, eski.id, true);
    await rolVer(eski.id, "yonetici");
    expect((await eski.istemci.rpc("yonetici_mi")).data).toBe(false);
    expect((await eski.istemci.rpc("yonetim_ozeti")).error?.code).toBe("42501");
  });
});

describe("başvuru kararı", () => {
  const basvur = async (hesap: Hesap) => {
    const firma = await firmaAc(hesap.id);
    const { data, error } = await admin
      .from("dogrulama_basvurulari")
      .insert({
        firma_id: firma, basvuran_id: hesap.id, vergi_no: "1234567890",
        vergi_dairesi: "Bursa", levha_yolu: `${hesap.id}/levha.pdf`,
      })
      .select("id").single();
    if (error) throw error;
    return data.id;
  };
  const karar = (id: string, degerler: { durum?: "onaylandi" | "reddedildi"; ret_gerekcesi?: string }) =>
    yonetici.istemci.from("dogrulama_basvurulari").update(degerler).eq("id", id);

  it("onay ve ret gerekçesiyle kayda geçer, başvurana bildirilir", async () => {
    const [iyi, kotu] = await Promise.all([hesapAc("uretici"), hesapAc("uretici")]);
    const [onaylanan, reddedilen] = await Promise.all([basvur(iyi), basvur(kotu)]);
    expect((await karar(onaylanan, { durum: "onaylandi" })).error).toBeNull();
    expect((await karar(reddedilen, { durum: "reddedildi", ret_gerekcesi: "   " })).error?.code).toBe("23514");
    expect((await karar(reddedilen, { durum: "reddedildi", ret_gerekcesi: "olmaz" })).error?.code).toBe("AN003");
    expect((await karar(reddedilen, { ret_gerekcesi: GEREKCE })).error?.code).toBe("42501");
    expect((await karar(reddedilen, { durum: "reddedildi", ret_gerekcesi: GEREKCE })).error).toBeNull();
    // Karardan sonra gerekçe değişmez.
    expect((await karar(reddedilen, { ret_gerekcesi: "Başka bir gerekçe yazıldı." })).error?.code).toBe("42501");

    expect(await kayitlar(onaylanan)).toMatchObject([
      { yapan_id: yonetici.id, eylem: "basvuru_onaylandi", gerekce: expect.stringContaining("uygun bulundu") },
    ]);
    expect(await kayitlar(reddedilen)).toMatchObject([
      { yapan_id: yonetici.id, eylem: "basvuru_reddedildi", gerekce: GEREKCE },
    ]);
    expect(await bildirimler(kotu.id)).toEqual([
      { tur: "basvuru_reddedildi", govde: GEREKCE, baglanti: "/dogrulama" },
    ]);
  });

  it("yönetici kendi başvurusuna karar veremez", async () => {
    const id = await basvur(yonetici);
    expect((await karar(id, { durum: "onaylandi" })).error?.code).toBe("42501");
  });
});

describe("özet, arama ve işlem kaydı", () => {
  it("özet sayıları gerçek kayıtlarla uyuşur", async () => {
    const say = async (tablo: "dogrulama_basvurulari" | "itirazlar" | "ilan_sikayetleri") => {
      const { data } = await admin.from(tablo).select("*").limit(1000);
      return data as unknown as { durum: string; olay_id?: string | null }[];
    };
    const oku = async () => ({
      ozet: await yonetimOzeti(yonetici.istemci),
      gercek: {
        bekleyen_basvuru: (await say("dogrulama_basvurulari")).filter((s) => s.durum === "beklemede").length,
        acik_itiraz: (await say("itirazlar")).filter((s) => s.olay_id && s.durum !== "karara_baglandi").length,
        yeni_sikayet: (await say("ilan_sikayetleri")).filter((s) => s.durum === "yeni").length,
      },
    });
    const once = await oku();
    expect(once.ozet).toEqual(once.gercek);
    expect(once.ozet.yeni_sikayet).toBeGreaterThan(0);

    const ilan = await ilanAc(alici.id);
    await sikayetEt(uretici, ilan);
    expect((await oku()).ozet.yeni_sikayet).toBe(once.ozet.yeni_sikayet + 1);
    await kaldir(yonetici, ilan);
    expect((await oku()).ozet).toEqual(once.ozet);
  });

  it("kullanıcı adıyla ve firma adıyla bulunur", async () => {
    const [ad, firma] = [`Ad${randomUUID().slice(0, 8)}`, `Firma${randomUUID().slice(0, 8)}`];
    const kisi = await hesapAc("uretici", { ad_soyad: `İlkay ${ad}` });
    await firmaAc(kisi.id, false, `${firma} Ltd.`);
    const bul = async (ara: string, askida = false) =>
      (await kullaniciListesi(yonetici.istemci, { filtre: { ara, askida }, imlec: null })).kullanicilar;
    for (const ara of [ad, `ilkay ${ad.toLowerCase()}`, firma]) {
      expect((await bul(ara)).map(({ id }) => id), ara).toEqual([kisi.id]);
    }
    expect((await bul(ad))[0]).toMatchObject({ roller: [{ rol: "uretici" }], firma: { ad: `${firma} Ltd.` } });
    expect(await bul(ad, true)).toEqual([]);
    await aski(yonetici, kisi.id, true);
    expect(await bul(ad, true)).toHaveLength(1);
    expect(await bul("%")).toEqual([]);
  });

  it("kullanıcı listesi imleçle atlamadan ilerler", async () => {
    const filtre = { ara: "", askida: false };
    const ilk = await kullaniciListesi(yonetici.istemci, { filtre, imlec: null });
    const ikinci = await kullaniciListesi(yonetici.istemci, { filtre, imlec: imlecOku(ilk.sonraki) });
    const { data } = await admin
      .from("profiller").select("id")
      .order("olusturulma", { ascending: false }).order("id", { ascending: false }).limit(40);
    expect([...ilk.kullanicilar, ...ikinci.kullanicilar].map(({ id }) => id)).toEqual(data!.map(({ id }) => id));
  });

  it("işlem kaydı kişiye, işleme ve tarihe göre süzülür, sayfalıdır", async () => {
    const ad = `Denetci${randomUUID().slice(0, 8)}`;
    const denetci = await hesapAc(null, { ad_soyad: ad });
    await rolVer(denetci.id, "yonetici");
    const hedef = await hesapAc("alici");
    // 27 kayıt: 14 askı, 13 açma.
    for (let i = 0; i < 27; i++) {
      expect((await aski(denetci, hedef.id, i % 2 === 0)).error).toBeNull();
    }
    const oku = (ek: Partial<Parameters<typeof kayitListesi>[1]["filtre"]>, imlec: string | null = null) =>
      kayitListesi(yonetici.istemci, {
        filtre: { ...FILTRESIZ, kisi: ad, ...ek }, imlec: imlecOku(imlec),
      });
    const ilk = await oku({});
    expect(ilk.kayitlar).toHaveLength(25);
    expect(ilk.kayitlar[0]).toMatchObject({ yapan: { id: denetci.id, ad_soyad: ad }, gerekce: GEREKCE });
    const ikinci = await oku({}, ilk.sonraki);
    expect(ikinci.kayitlar).toHaveLength(2);
    expect(ikinci.sonraki).toBeNull();
    expect(new Set([...ilk.kayitlar, ...ikinci.kayitlar].map(({ id }) => id)).size).toBe(27);

    expect((await oku({ eylem: "hesap_acildi" })).kayitlar).toHaveLength(13);
    const gun = (fark: number) =>
      new Date(Date.now() + 3 * 3_600_000 + fark * 86_400_000).toISOString().slice(0, 10);
    expect((await oku({ baslangic: gun(-1), bitis: gun(1) })).kayitlar).toHaveLength(25);
    expect((await oku({ baslangic: gun(2) })).kayitlar).toEqual([]);
    expect((await oku({ bitis: gun(-2) })).kayitlar).toEqual([]);
    expect((await oku({ kisi: `yok${ad}` })).kayitlar).toEqual([]);
  });

  it("ekrandaki işlem listesi veritabanında yazılan bütün işlemleri kapsar", async () => {
    const { data } = await admin.from("islem_kaydi").select("eylem").order("olusturulma", { ascending: false }).limit(1000);
    for (const eylem of new Set(data!.map((k) => k.eylem))) expect(EYLEMLER).toContain(eylem);
  });

  it("işlem kaydını yönetici ve sunucu dahil kimse değiştiremez, silemez, uyduramaz", async () => {
    const { data } = await admin.from("islem_kaydi").select("id").limit(1).single();
    for (const istemci of [yonetici.istemci, admin]) {
      const degistir = await istemci.from("islem_kaydi").update({ gerekce: "Değişti" }).eq("id", data!.id);
      const sil = await istemci.from("islem_kaydi").delete().eq("id", data!.id);
      expect([degistir.error?.code, sil.error?.code]).toEqual(["42501", "42501"]);
    }
    const ekle = await yonetici.istemci.from("islem_kaydi").insert({ eylem: "ilan_kaldirildi" });
    expect(ekle.error?.code).toBe("42501");
  });
});
