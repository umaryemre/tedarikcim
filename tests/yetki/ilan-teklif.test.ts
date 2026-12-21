import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { kisitIletisi } from "@/lib/etiketler";
import {
  firmaAc,
  hesapAc,
  hesaplariSil,
  ilanAc,
  sunucu,
  ziyaretci,
  type Hesap,
} from "./yardimci";

const admin = sunucu();

describe("ilan ve teklif yetkisi", () => {
  let alici: Hesap;
  let alici2: Hesap;
  let dogrulanmisUretici: Hesap;
  let dogrulanmamisUretici: Hesap;
  let toptanci: Hesap;
  let herkesIlani: string;
  let gizliIlan: string;

  beforeAll(async () => {
    alici = await hesapAc("alici");
    alici2 = await hesapAc("alici");
    dogrulanmisUretici = await hesapAc("uretici");
    dogrulanmamisUretici = await hesapAc("uretici");
    toptanci = await hesapAc("toptanci");
    await firmaAc(dogrulanmisUretici.id, true);
    await firmaAc(dogrulanmamisUretici.id, false);
    await firmaAc(toptanci.id, true);
    herkesIlani = await ilanAc(alici.id);
    gizliIlan = await ilanAc(alici.id, { gorunurluk: "dogrulanmis", baslik: "Yalnızca doğrulanmışlara açık" });
  });

  afterAll(hesaplariSil);

  describe("ilan açma", () => {
    const yeni = (sahipId: string, tur: "uretim_talebi" | "toptan_alim" | "stok_ilani") => ({
      sahip_id: sahipId,
      tur,
      baslik: "Deneme ilanı başlığı",
      adet: 100,
      sehir: "Bursa",
    });

    it("alıcı talep açar ama stok ilanı açamaz", async () => {
      const iyi = await alici.istemci.from("gonderiler").insert(yeni(alici.id, "toptan_alim")).select("id");
      expect(iyi.data).toHaveLength(1);
      const kotu = await alici.istemci.from("gonderiler").insert(yeni(alici.id, "stok_ilani"));
      expect(kotu.error?.code).toBe("42501");
    });

    it("üretici talep açamaz; toptancı yalnızca stok ilanı açar", async () => {
      const uretici = await dogrulanmisUretici.istemci
        .from("gonderiler")
        .insert(yeni(dogrulanmisUretici.id, "uretim_talebi"));
      expect(uretici.error?.code).toBe("42501");

      const stok = await toptanci.istemci.from("gonderiler").insert(yeni(toptanci.id, "stok_ilani")).select("id");
      expect(stok.data).toHaveLength(1);
      const talep = await toptanci.istemci.from("gonderiler").insert(yeni(toptanci.id, "toptan_alim"));
      expect(talep.error?.code).toBe("42501");
    });

    it("başkası adına ilan açılamaz", async () => {
      const { error } = await alici.istemci.from("gonderiler").insert(yeni(alici2.id, "uretim_talebi"));
      expect(error?.code).toBe("42501");
    });

    it("adet sıfır olamaz ve hata Türkçe iletiye çevrilir", async () => {
      const { error } = await alici.istemci
        .from("gonderiler")
        .insert({ ...yeni(alici.id, "uretim_talebi"), adet: 0 });
      expect(error?.code).toBe("23514");
      expect(kisitIletisi(error!.message)).toBe("Adet sıfırdan büyük olmalıdır.");
    });

    it("durum alanı ekleme sırasında istemciden verilemez", async () => {
      const { error } = await alici.istemci
        .from("gonderiler")
        .insert({ ...yeni(alici.id, "uretim_talebi"), durum: "kaldirildi" } as never);
      expect(error?.code).toBe("42501");
    });
  });

  describe("görünürlük", () => {
    it("doğrulanmış firma yalnızca-doğrulanmış ilanı görür", async () => {
      const { data } = await dogrulanmisUretici.istemci.from("gonderiler").select("id").eq("id", gizliIlan);
      expect(data).toHaveLength(1);
    });

    it("doğrulanmamış firma, başka alıcı ve ziyaretçi göremez; sahibi görür", async () => {
      for (const hesap of [dogrulanmamisUretici, alici2]) {
        const { data } = await hesap.istemci.from("gonderiler").select("id").eq("id", gizliIlan);
        expect(data).toEqual([]);
      }
      const anonim = await ziyaretci().from("gonderiler").select("id").eq("id", gizliIlan);
      expect(anonim.data).toEqual([]);
      const sahip = await alici.istemci.from("gonderiler").select("id").eq("id", gizliIlan);
      expect(sahip.data).toHaveLength(1);
    });

    it("herkese açık ilanı doğrulanmamış firma da görür", async () => {
      const { data } = await dogrulanmamisUretici.istemci.from("gonderiler").select("id").eq("id", herkesIlani);
      expect(data).toHaveLength(1);
    });

    it("kaldırılmış ilanı sahibi dışındakiler göremez", async () => {
      const kaldirilan = await ilanAc(alici.id, { durum: "kaldirildi", baslik: "Kaldırılmış ilan örneği" });
      const baska = await dogrulanmisUretici.istemci.from("gonderiler").select("id").eq("id", kaldirilan);
      expect(baska.data).toEqual([]);
    });
  });

  describe("ilan düzenleme", () => {
    it("başkası güncelleyemez ve silemez", async () => {
      const guncelle = await alici2.istemci
        .from("gonderiler")
        .update({ baslik: "Ele geçirildi!" })
        .eq("id", herkesIlani)
        .select();
      expect(guncelle.data).toEqual([]);
      const sil = await alici2.istemci.from("gonderiler").delete().eq("id", herkesIlani).select();
      expect(sil.data).toEqual([]);
      const { data } = await admin.from("gonderiler").select("baslik").eq("id", herkesIlani).single();
      expect(data?.baslik).not.toBe("Ele geçirildi!");
    });

    it("sahibi kapatabilir ama kaldırılmış duruma alamaz; sahibini değiştiremez", async () => {
      const ilan = await ilanAc(alici.id, { baslik: "Durumu değişecek ilan" });
      const kapat = await alici.istemci.from("gonderiler").update({ durum: "kapandi" }).eq("id", ilan).select();
      expect(kapat.data).toHaveLength(1);
      const kaldir = await alici.istemci.from("gonderiler").update({ durum: "kaldirildi" }).eq("id", ilan);
      expect(kaldir.error?.code).toBe("42501");
      const sahip = await alici.istemci.from("gonderiler").update({ sahip_id: alici2.id } as never).eq("id", ilan);
      expect(sahip.error?.code).toBe("42501");
    });

    it("parçayı yalnızca ilan sahibi ekler; ziyaretçi herkese açık ilanın parçalarını okur", async () => {
      const iyi = await alici.istemci
        .from("gonderi_parcalari")
        .insert({ gonderi_id: herkesIlani, ad: "Ana gövde", adet: 500 })
        .select("id");
      expect(iyi.data).toHaveLength(1);
      const kotu = await alici2.istemci
        .from("gonderi_parcalari")
        .insert({ gonderi_id: herkesIlani, ad: "Sahte parça", adet: 1 });
      expect(kotu.error?.code).toBe("42501");
      const okuma = await ziyaretci().from("gonderi_parcalari").select("id").eq("gonderi_id", herkesIlani);
      expect(okuma.data).toHaveLength(1);
      const gizli = await ziyaretci().from("gonderi_parcalari").select("id").eq("gonderi_id", gizliIlan);
      expect(gizli.data).toEqual([]);
    });
  });

  describe("teklif", () => {
    const teklif = (gonderiId: string, veren: string) => ({
      gonderi_id: gonderiId,
      veren_id: veren,
      birim_fiyat_kurus: 9900,
      en_az_adet: 50,
      sure_gun: 14,
    });
    let teklifId: string;

    it("doğrulanmış üretici görebildiği ilana teklif verir", async () => {
      const { data, error } = await dogrulanmisUretici.istemci
        .from("teklifler")
        .insert(teklif(herkesIlani, dogrulanmisUretici.id))
        .select("id")
        .single();
      expect(error).toBeNull();
      teklifId = data!.id;
    });

    it("aynı ilana ikinci bekleyen teklif verilemez", async () => {
      const { error } = await dogrulanmisUretici.istemci
        .from("teklifler")
        .insert(teklif(herkesIlani, dogrulanmisUretici.id));
      expect(error?.code).toBe("23505");
      expect(kisitIletisi(error!.message)).toBe("Bu ilana zaten bekleyen bir teklifiniz var.");
    });

    it("alıcı rolü teklif veremez; görmediği ilana da veremez", async () => {
      const alicidan = await alici2.istemci.from("teklifler").insert(teklif(herkesIlani, alici2.id));
      expect(alicidan.error?.code).toBe("42501");
      const gizliye = await dogrulanmamisUretici.istemci
        .from("teklifler")
        .insert(teklif(gizliIlan, dogrulanmamisUretici.id));
      expect(gizliye.error?.code).toBe("42501");
    });

    it("başkası adına teklif verilemez", async () => {
      const { error } = await toptanci.istemci.from("teklifler").insert(teklif(herkesIlani, dogrulanmisUretici.id));
      expect(error?.code).toBe("42501");
    });

    it("negatif fiyat reddedilir", async () => {
      const { error } = await toptanci.istemci
        .from("teklifler")
        .insert({ ...teklif(herkesIlani, toptanci.id), birim_fiyat_kurus: -1 });
      expect(error?.code).toBe("23514");
      expect(kisitIletisi(error!.message)).toBe("Fiyat eksi olamaz.");
    });

    it("teklifi yalnızca veren, ilan sahibi ve yönetici görür", async () => {
      const veren = await dogrulanmisUretici.istemci.from("teklifler").select("id").eq("id", teklifId);
      expect(veren.data).toHaveLength(1);
      const sahip = await alici.istemci.from("teklifler").select("id").eq("id", teklifId);
      expect(sahip.data).toHaveLength(1);
      for (const hesap of [dogrulanmamisUretici, alici2, toptanci]) {
        const { data } = await hesap.istemci.from("teklifler").select("id").eq("id", teklifId);
        expect(data).toEqual([]);
      }
      const anonim = await ziyaretci().from("teklifler").select("id").eq("id", teklifId);
      expect(anonim.error?.code).toBe("42501");
    });

    it("veren kendini kabul edemez; ilan sahibi doğrudan karar yazamaz", async () => {
      const kabul = await dogrulanmisUretici.istemci.from("teklifler").update({ durum: "kabul" }).eq("id", teklifId);
      expect(kabul.error?.code).toBe("42501");
      const sahip = await alici.istemci.from("teklifler").update({ durum: "kabul" }).eq("id", teklifId).select();
      expect(sahip.data).toEqual([]);
      const { data } = await admin.from("teklifler").select("durum").eq("id", teklifId).single();
      expect(data?.durum).toBe("beklemede");
    });

    it("veren fiyatı düzenler, geri çeker; geri çekilen teklif değiştirilemez", async () => {
      const duzenle = await dogrulanmisUretici.istemci
        .from("teklifler")
        .update({ birim_fiyat_kurus: 9500 })
        .eq("id", teklifId)
        .select();
      expect(duzenle.data).toHaveLength(1);
      const cek = await dogrulanmisUretici.istemci
        .from("teklifler")
        .update({ durum: "geri_cekildi" })
        .eq("id", teklifId)
        .select();
      expect(cek.data).toHaveLength(1);
      const sonra = await dogrulanmisUretici.istemci
        .from("teklifler")
        .update({ birim_fiyat_kurus: 1 })
        .eq("id", teklifId)
        .select();
      expect(sonra.data).toEqual([]);
    });

    it("geri çekildikten sonra yeniden teklif verilebilir", async () => {
      const { error } = await dogrulanmisUretici.istemci
        .from("teklifler")
        .insert(teklif(herkesIlani, dogrulanmisUretici.id));
      expect(error).toBeNull();
    });
  });

  describe("toptancı kataloğu", () => {
    it("yalnızca toptancı stok ürünü açar; kademeyi yalnızca ürün sahibi yönetir", async () => {
      const iyi = await toptanci.istemci
        .from("stok_urunleri")
        .insert({ sahip_id: toptanci.id, ad: "Deneme ürünü 5 L", stok_adedi: 100 })
        .select("id")
        .single();
      expect(iyi.error).toBeNull();
      const urunId = iyi.data!.id;

      const uretici = await dogrulanmisUretici.istemci
        .from("stok_urunleri")
        .insert({ sahip_id: dogrulanmisUretici.id, ad: "Yetkisiz ürün", stok_adedi: 1 });
      expect(uretici.error?.code).toBe("42501");

      const kademe = await toptanci.istemci
        .from("fiyat_kademeleri")
        .insert({ stok_urunu_id: urunId, en_az_adet: 10, birim_fiyat_kurus: 1500 });
      expect(kademe.error).toBeNull();
      const tekrar = await toptanci.istemci
        .from("fiyat_kademeleri")
        .insert({ stok_urunu_id: urunId, en_az_adet: 10, birim_fiyat_kurus: 1400 });
      expect(tekrar.error?.code).toBe("23505");
      const baskasi = await dogrulanmisUretici.istemci
        .from("fiyat_kademeleri")
        .insert({ stok_urunu_id: urunId, en_az_adet: 20, birim_fiyat_kurus: 1 });
      expect(baskasi.error?.code).toBe("42501");

      const duzenle = await dogrulanmisUretici.istemci
        .from("stok_urunleri")
        .update({ stok_adedi: 0 })
        .eq("id", urunId)
        .select();
      expect(duzenle.data).toEqual([]);

      const negatif = await toptanci.istemci.from("stok_urunleri").update({ stok_adedi: -5 }).eq("id", urunId);
      expect(negatif.error?.code).toBe("23514");
    });

    it("pasif ürünü yalnızca sahibi görür", async () => {
      const { data } = await toptanci.istemci
        .from("stok_urunleri")
        .insert({ sahip_id: toptanci.id, ad: "Pasif deneme ürünü", aktif: false })
        .select("id")
        .single();
      const baska = await dogrulanmisUretici.istemci.from("stok_urunleri").select("id").eq("id", data!.id);
      expect(baska.data).toEqual([]);
      const sahip = await toptanci.istemci.from("stok_urunleri").select("id").eq("id", data!.id);
      expect(sahip.data).toHaveLength(1);
    });
  });
});
