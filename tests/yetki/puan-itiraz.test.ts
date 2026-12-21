import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { durulanDurum, type AnlasmaDurumu } from "@/lib/anlasma/kurallar";
import { anlasmaAyrintisi } from "@/lib/anlasma/liste";
import { gunYaz } from "@/lib/bicim";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { kararDurumu, SONUCLAR } from "@/lib/itiraz/kurallar";
import {
  anlasmaItirazlari,
  ITIRAZ_SAYFA_BOYU,
  itirazListesi,
  itirazYazismasi,
  YAZISMA_SAYFA_BOYU,
} from "@/lib/itiraz/liste";
import { firmaOrtalamalari, PUAN_SURESI_GUN } from "@/lib/puan/kurallar";
import { puanListesi, YORUM_SAYFA_BOYU } from "@/lib/puan/liste";
import {
  firmaAc,
  hesapAc,
  hesaplariSil,
  ilanAc,
  rolVer,
  sunucu,
  ziyaretci,
  type Hesap,
} from "./yardimci";

const admin = sunucu();
const GEREKCE = "Teslim edilen ürünler numuneyle uyuşmuyor.";
const PDF = new TextEncoder().encode("%PDF-1.4\n%örnek\n");
const GUN = 24 * 60 * 60 * 1000;

describe("puan ve itiraz", () => {
  let alici: Hesap;
  let saglayici: Hesap;
  let disari: Hesap;
  let yonetici: Hesap;
  let firmaId: string;
  const ekler: string[] = [];

  beforeAll(async () => {
    [alici, saglayici, disari, yonetici] = await Promise.all([
      hesapAc("alici", { ad_soyad: "Ayşe Alıcı" }),
      hesapAc("uretici"),
      hesapAc("uretici"),
      hesapAc(null),
    ]);
    await rolVer(yonetici.id, "yonetici");
    firmaId = await firmaAc(saglayici.id, true, "Puan Test Üretim A.Ş.");
  });

  afterAll(async () => {
    if (ekler.length > 0) await admin.storage.from("itiraz-ekleri").remove(ekler);
    await hesaplariSil();
  });

  async function anlasmaAc(durum: AnlasmaDurumu = "anlasildi", taraf = { alici, saglayici }) {
    const gonderi_id = await ilanAc(taraf.alici.id);
    const { data: teklif } = await admin
      .from("teklifler")
      .insert({
        gonderi_id,
        veren_id: taraf.saglayici.id,
        birim_fiyat_kurus: 12500,
        en_az_adet: 100,
        sure_gun: 21,
        durum: "kabul",
      })
      .select("id")
      .single()
      .throwOnError();
    const { data } = await admin
      .from("anlasmalar")
      .insert({
        teklif_id: teklif.id,
        gonderi_id,
        alici_id: taraf.alici.id,
        saglayici_id: taraf.saglayici.id,
        adet: 500,
        birim_fiyat_kurus: 12500,
        kapora_orani: 30,
        durum,
      })
      .select("id")
      .single()
      .throwOnError();
    return data.id;
  }

  const oku = async (id: string) => {
    const { data } = await admin
      .from("anlasmalar")
      .select("durum, guncellenme, puan_bitis")
      .eq("id", id)
      .single()
      .throwOnError();
    return data;
  };
  const firma = async (id = firmaId) => {
    const { data } = await ziyaretci()
      .from("firmalar")
      .select(
        `puan_sayisi, puan_ortalamasi, kalite_ortalamasi, teslim_ortalamasi, iletisim_ortalamasi,
         odeme_ortalamasi, tamamlanan_is_sayisi`,
      )
      .eq("id", id)
      .single()
      .throwOnError();
    return data;
  };

  const aliciPuani = (id: string, [kalite, zamaninda_teslim, iletisim]: number[], yorum?: string) =>
    alici.istemci.from("puanlar").insert({
      anlasma_id: id,
      puanlayan_id: alici.id,
      puanlanan_id: saglayici.id,
      puan: 1,
      kalite,
      zamaninda_teslim,
      iletisim,
      yorum,
    });
  const firmaPuani = (id: string, [odeme, iletisim]: number[]) =>
    saglayici.istemci.from("puanlar").insert({
      anlasma_id: id,
      puanlayan_id: saglayici.id,
      puanlanan_id: alici.id,
      puan: 1,
      odeme,
      iletisim,
    });

  describe("puan", () => {
    it("tamamlanmamış anlaşmada ve taraf olmayan için reddedilir", async () => {
      for (const durum of ["anlasildi", "teslim_edildi", "itirazda", "iptal"] as const) {
        expect((await aliciPuani(await anlasmaAc(durum), [5, 5, 5])).error?.code, durum).toBe("42501");
      }
      const id = await anlasmaAc("tamamlandi");
      const ortak = { anlasma_id: id, puan: 5, puanlanan_id: saglayici.id };
      const ilgisiz = await disari.istemci
        .from("puanlar")
        .insert({ ...ortak, puanlayan_id: disari.id });
      expect(ilgisiz.error?.code).toBe("42501");
      const adina = await disari.istemci.from("puanlar").insert({ ...ortak, puanlayan_id: alici.id });
      expect(adina.error?.code).toBe("42501");
      const oturumsuz = await ziyaretci().from("puanlar").insert({ ...ortak, puanlayan_id: alici.id });
      expect(oturumsuz.error?.code).toBe("42501");
      // Puanlanan, anlaşmanın karşı tarafı olmalıdır.
      const baskasina = await alici.istemci
        .from("puanlar")
        .insert({ ...ortak, puanlayan_id: alici.id, puanlanan_id: disari.id });
      expect(baskasina.error?.code).toBe("42501");
    });

    it("iki taraf da verene kadar gizlidir; sonra ikisi birlikte açılır ve ortalamaya yansır", async () => {
      const id = await anlasmaAc("tamamlandi");
      const once = await firma();
      const yorum = `Zamanında geldi ${randomUUID()}. Aramak için 0532 123 45 67.`;
      expect((await aliciPuani(id, [5, 4, 4], yorum)).error).toBeNull();
      expect((await aliciPuani(id, [1, 1, 1])).error?.code).toBe("23505");

      // Puanlanan taraf ve ziyaretçi göremez, ortalama değişmez; veren kendi puanını görür.
      for (const istemci of [saglayici.istemci, ziyaretci(), yonetici.istemci]) {
        const { data } = await istemci.from("puanlar").select("id").like("yorum", `${yorum.slice(0, 40)}%`);
        expect(data).toEqual([]);
      }
      const gorunen = async (hesap: Hesap) =>
        (await hesap.istemci.rpc("anlasma_puanlari", { p_anlasma_id: id }).throwOnError()).data;
      expect(await gorunen(saglayici)).toEqual([]);
      expect(await gorunen(alici)).toMatchObject([{ benim: true, puan: 4.33, acik: false }]);
      expect(await firma()).toEqual(once);

      expect((await firmaPuani(id, [3, 4])).error).toBeNull();
      expect(await gorunen(saglayici)).toHaveLength(2);
      expect(await gorunen(alici)).toHaveLength(2);
      expect(await gorunen(disari)).toEqual([]);
      const { data: acilan } = await ziyaretci()
        .from("puanlar")
        .select("puan, yorum, puanlayan_sifati, kalite, zamaninda_teslim, iletisim, odeme")
        .like("yorum", `${yorum.slice(0, 40)}%`);
      expect(acilan).toHaveLength(1);
      expect(acilan![0]).toMatchObject({ puan: 4.33, puanlayan_sifati: "alici", odeme: null });
      expect(acilan![0].yorum).toContain("[gizlendi]");
      expect(acilan![0].yorum).not.toContain("0532");
      expect((await firma()).puan_sayisi).toBe(once.puan_sayisi + 1);
    });

    it("karşı tarafın puan verip vermediği, reddedilen denemeden anlaşılmaz", async () => {
      const id = await anlasmaAc("tamamlandi");
      const dene = async () => {
        const { error } = await saglayici.istemci
          .from("puanlar")
          .insert({
            anlasma_id: id,
            puanlayan_id: saglayici.id,
            puanlanan_id: alici.id,
            puan: 3,
            yorum: "a".repeat(1001),
          })
          .select("id");
        return error?.code;
      };
      const once = await dene();
      expect(once).toBeDefined();
      expect((await aliciPuani(id, [5, 5, 5])).error).toBeNull();
      expect(await dene()).toBe(once);
    });

    it("kimin puanladığı ve hangi anlaşma olduğu dışarıya verilmez", async () => {
      for (const istemci of [ziyaretci(), disari.istemci, saglayici.istemci]) {
        for (const sutun of ["puanlayan_id", "anlasma_id"] as const) {
          expect((await istemci.from("puanlar").select(sutun).limit(1)).error?.code, sutun).toBe("42501");
        }
      }
    });

    it("saklanan ortalama, ekrandaki hesap işleviyle aynıdır", async () => {
      for (const olcutler of [
        [5, 5, 4],
        [2, 3, 5],
        [1, 4, 4],
      ]) {
        const id = await anlasmaAc("tamamlandi");
        // Sıra fark etmez: önce firma, sonra alıcı.
        expect((await firmaPuani(id, [5, 5])).error).toBeNull();
        expect((await aliciPuani(id, olcutler)).error).toBeNull();
      }
      const { data } = await admin
        .from("puanlar")
        .select("puan, kalite, zamaninda_teslim, iletisim, odeme")
        .eq("puanlanan_id", saglayici.id)
        .eq("acik", true)
        .throwOnError();
      expect(data.length).toBeGreaterThanOrEqual(3);
      expect(await firma()).toMatchObject(firmaOrtalamalari(data));
    });

    it("iki taraf aynı anda puan verirse ikisi de açılır", async () => {
      for (let tur = 0; tur < 5; tur++) {
        const id = await anlasmaAc("tamamlandi");
        const sonuclar = await Promise.all([aliciPuani(id, [4, 4, 4]), firmaPuani(id, [4, 4])]);
        expect(sonuclar.map(({ error }) => error)).toEqual([null, null]);
        const { data } = await admin.from("puanlar").select("acik").eq("anlasma_id", id);
        expect(data).toEqual([{ acik: true }, { acik: true }]);
      }
    });

    it("14 gün dolunca yeni puan alınmaz, gizli kalan puan açılır", async () => {
      const id = await anlasmaAc("tamamlandi");
      const { puan_bitis } = await oku(id);
      const kalan = (Date.parse(puan_bitis!) - Date.now()) / GUN;
      expect(kalan).toBeGreaterThan(PUAN_SURESI_GUN - 0.1);
      expect(kalan).toBeLessThan(PUAN_SURESI_GUN + 0.1);

      expect((await aliciPuani(id, [2, 2, 2])).error).toBeNull();
      const once = await firma();
      await admin.rpc("suresi_dolan_puanlari_ac").throwOnError();
      expect((await firma()).puan_sayisi).toBe(once.puan_sayisi);

      await admin
        .from("anlasmalar")
        .update({ puan_bitis: new Date(Date.now() - 3_600_000).toISOString() })
        .eq("id", id)
        .throwOnError();
      expect((await firmaPuani(id, [1, 1])).error?.code).toBe("PU001");
      expect((await alici.istemci.rpc("suresi_dolan_puanlari_ac")).error?.code).toBe("42501");
      // Zamanlanmış iş araya girmiş olabilir; sonuç aynıdır.
      await admin.rpc("suresi_dolan_puanlari_ac").throwOnError();
      expect((await firma()).puan_sayisi).toBe(once.puan_sayisi + 1);
      const { data } = await saglayici.istemci.rpc("anlasma_puanlari", { p_anlasma_id: id });
      expect(data).toMatchObject([{ benim: false, puan: 2, acik: true }]);
    });

    it("ölçüt 1-5 dışına çıkamaz; karşı tarafın ölçütü ve gizlilik alanı yazılamaz", async () => {
      const id = await anlasmaAc("tamamlandi");
      expect((await aliciPuani(id, [6, 5, 5])).error?.code).toBe("23514");
      expect((await aliciPuani(id, [0, 5, 5])).error?.code).toBe("23514");
      const ortak = { anlasma_id: id, puanlayan_id: alici.id, puanlanan_id: saglayici.id, puan: 5 };
      const odemeli = await alici.istemci.from("puanlar").insert({ ...ortak, odeme: 5 });
      expect(odemeli.error?.code).toBe("23514");
      for (const ek of [{ acik: true }, { puanlayan_sifati: "toptanci" as const }]) {
        expect((await alici.istemci.from("puanlar").insert({ ...ortak, ...ek })).error?.code).toBe("42501");
      }
    });

    it("tamamlanan iş sayılır; firmasını sonradan ekleyenin geçmişi de sayılır", async () => {
      const yeni = await hesapAc("alici");
      const { tamamlanan_is_sayisi: once } = await firma();
      const id = await anlasmaAc("teslim_edildi", { alici: yeni, saglayici });
      expect((await firma()).tamamlanan_is_sayisi).toBe(once);
      const { error } = await yeni.istemci.rpc("anlasma_ilerlet", {
        p_anlasma_id: id,
        p_yeni: "tamamlandi",
        p_surum: (await oku(id)).guncellenme,
      });
      expect(error).toBeNull();
      expect((await firma()).tamamlanan_is_sayisi).toBe(once + 1);
      const yeniFirma = await firmaAc(yeni.id);
      expect(await firma(yeniFirma)).toMatchObject({
        tamamlanan_is_sayisi: 1,
        puan_sayisi: 0,
        kalite_ortalamasi: null,
      });
    });

    it("yorumlar eksiksiz ve yinelemesiz sayfalanır", async () => {
      for (let sira = 0; sira < YORUM_SAYFA_BOYU + 2; sira++) {
        const id = await anlasmaAc("tamamlandi");
        await Promise.all([aliciPuani(id, [3, 3, 3]), firmaPuani(id, [3, 3])]);
      }
      const { puan_sayisi } = await firma();
      const kimlikler: string[] = [];
      let imlec: string | null = null;
      do {
        const sayfa: Awaited<ReturnType<typeof puanListesi>> = await puanListesi(ziyaretci(), {
          sahipId: saglayici.id,
          imlec: imlecOku(imlec),
        });
        expect(sayfa.puanlar.length).toBeLessThanOrEqual(YORUM_SAYFA_BOYU);
        kimlikler.push(...sayfa.puanlar.map(({ id }) => id));
        imlec = sayfa.sonraki;
      } while (imlec);
      expect(kimlikler).toHaveLength(puan_sayisi);
      expect(new Set(kimlikler).size).toBe(puan_sayisi);
    });
  });

  describe("itiraz", () => {
    const itirazAc = async (hesap: Hesap, id: string, p_ek_yolu?: string, p_aciklama = GEREKCE) =>
      hesap.istemci.rpc("itiraz_ac", {
        p_anlasma_id: id,
        p_surum: (await oku(id)).guncellenme,
        p_neden: "kalite",
        p_aciklama,
        p_ek_yolu,
      });
    const itirazOku = async (id: string) => (await anlasmaItirazlari(admin, id))[0];
    const karar = (hesap: Hesap, p_itiraz_id: string, p_sonuc: (typeof SONUCLAR)[number], p_gerekce = "Kayıtlara göre karar verildi.") =>
      hesap.istemci.rpc("itiraz_karar_ver", { p_itiraz_id, p_sonuc, p_gerekce });
    const bildirimler = async (hesap: Hesap, id: string) => {
      const { data } = await hesap.istemci
        .from("bildirimler")
        .select("tur")
        .eq("baglanti", `/anlasmalar/${id}`)
        .order("olusturulma");
      return data!.map(({ tur }) => tur);
    };

    it("nedeniyle açılır, siparişi durdurur; yetkisiz ve gerekçesiz açılmaz", async () => {
      const id = await anlasmaAc("uretimde");
      for (const hesap of [disari, yonetici]) {
        expect((await itirazAc(hesap, id)).error?.code).toBe("42501");
      }
      expect((await itirazAc(alici, id, undefined, "kısa")).error?.code).toBe("AN003");
      expect((await itirazAc(alici, id)).error).toBeNull();
      expect(await itirazOku(id)).toMatchObject({ neden: "kalite", acan_id: alici.id, durum: "acik" });
      expect((await itirazAc(saglayici, id)).error?.code).toBe("AN002");

      const { guncellenme } = await oku(id);
      const adim = await saglayici.istemci.rpc("anlasma_ilerlet", {
        p_anlasma_id: id,
        p_yeni: "teslim_edildi",
        p_surum: guncellenme,
      });
      expect(adim.error?.code).toBe("AN002");
      expect((await oku(id)).durum).toBe("itirazda");
      // Kapora göndermeden önce ve biten siparişte itiraz yoktur.
      for (const durum of ["anlasildi", "tamamlandi", "iptal"] as const) {
        expect((await itirazAc(alici, await anlasmaAc(durum))).error?.code, durum).toBe("AN002");
      }
    });

    it("karşı taraf bir kez yanıtlar; açan, ilgisiz kişi ve yönetici yanıtlayamaz", async () => {
      const id = await anlasmaAc("uretimde");
      await itirazAc(alici, id).then(({ error }) => expect(error).toBeNull());
      const { id: itirazId } = await itirazOku(id);
      const yanitla = (hesap: Hesap, p_yanit = "Ürünler onaylı numuneyle birebir aynıdır.") =>
        hesap.istemci.rpc("itiraz_yanitla", { p_itiraz_id: itirazId, p_yanit });
      for (const hesap of [alici, disari, yonetici]) {
        expect((await yanitla(hesap)).error?.code).toBe("42501");
      }
      expect((await yanitla(saglayici, " kısa ")).error?.code).toBe("AN003");
      // Tabloya doğrudan yazılan boş yanıt, tek yanıt hakkını tüketemez.
      const bos = await saglayici.istemci.from("itirazlar").update({ yanit: "" }).eq("id", itirazId);
      expect(bos.error?.code).toBe("42501");
      expect((await yanitla(saglayici)).error).toBeNull();
      expect((await yanitla(saglayici)).error?.code).toBe("IT001");
      expect(await itirazOku(id)).toMatchObject({ durum: "yanitlandi", yanit_zamani: expect.any(String) });
      expect(await bildirimler(alici, id)).toEqual(["itiraz_yaniti"]);

      // Tabloya doğrudan yazarak da değiştirilemez.
      for (const hesap of [saglayici, yonetici]) {
        const dogrudan = await hesap.istemci
          .from("itirazlar")
          .update({ yanit: "Değiştirilmiş yanıt metni" })
          .eq("id", itirazId);
        expect(dogrudan.error?.code).toBe("42501");
      }
    });

    it.each(SONUCLAR)("yönetici kararı siparişe uygulanır ve iki tarafa bildirilir: %s", async (sonuc) => {
      const id = await anlasmaAc("uretimde");
      expect((await itirazAc(saglayici, id)).error).toBeNull();
      const { id: itirazId } = await itirazOku(id);
      for (const hesap of [alici, saglayici, disari]) {
        expect((await karar(hesap, itirazId, sonuc)).error?.code).toBe("42501");
      }
      expect((await ziyaretci().rpc("itiraz_karar_ver", { p_itiraz_id: itirazId, p_sonuc: sonuc, p_gerekce: GEREKCE })).error?.code).toBe("42501");
      expect((await karar(yonetici, itirazId, sonuc, "kısa")).error?.code).toBe("AN003");
      // Doğrudan yazılan karar siparişi itirazda bırakırdı; reddedilir.
      const dogrudan = await yonetici.istemci.from("itirazlar").update({ karar: GEREKCE }).eq("id", itirazId);
      expect(dogrudan.error?.code).toBe("42501");
      expect((await oku(id)).durum).toBe("itirazda");

      expect((await karar(yonetici, itirazId, sonuc)).error).toBeNull();
      expect((await karar(yonetici, itirazId, sonuc)).error?.code).toBe("IT001");
      expect((await oku(id)).durum).toBe(kararDurumu(sonuc, "uretimde"));

      // İki taraf da kararı ve gerekçesini görür.
      for (const hesap of [alici, saglayici]) {
        const [gorunen] = await anlasmaItirazlari(hesap.istemci, id);
        expect(gorunen).toMatchObject({
          durum: "karara_baglandi",
          sonuc,
          karar: "Kayıtlara göre karar verildi.",
        });
        expect((await bildirimler(hesap, id)).at(-1)).toBe(`itiraz_${sonuc}`);
      }
      const anlasma = (await anlasmaAyrintisi(alici.istemci, id))!;
      expect(anlasma.olaylar[0]).toMatchObject({ onceki_durum: "itirazda", yapan_id: yonetici.id });
      if (sonuc === "iptal") expect(durulanDurum(anlasma.olaylar)).toBe("uretimde");
      if (sonuc === "surdur") {
        // Sipariş kaldığı yerden ilerler ve yeniden itiraz açılabilir.
        const { error } = await saglayici.istemci.rpc("anlasma_ilerlet", {
          p_anlasma_id: id,
          p_yeni: "teslim_edildi",
          p_surum: (await oku(id)).guncellenme,
        });
        expect(error).toBeNull();
        expect((await itirazAc(alici, id)).error).toBeNull();
      }
      if (sonuc === "tamamlandi") expect((await aliciPuani(id, [1, 1, 1])).error).toBeNull();

      const { data: kayit } = await yonetici.istemci
        .from("islem_kaydi")
        .select("yapan_id, ayrinti")
        .eq("eylem", "itiraz_karari")
        .eq("hedef_id", itirazId);
      expect(kayit).toEqual([{ yapan_id: yonetici.id, ayrinti: { anlasma_id: id, sonuc } }]);
    });

    it("anlaşmanın tarafı olan yönetici kendi itirazına karar veremez", async () => {
      const tarafYonetici = await hesapAc("alici");
      await rolVer(tarafYonetici.id, "yonetici");
      const id = await anlasmaAc("uretimde", { alici: tarafYonetici, saglayici });
      expect((await itirazAc(tarafYonetici, id)).error).toBeNull();
      const { id: itirazId } = await itirazOku(id);
      expect((await karar(tarafYonetici, itirazId, "iptal")).error?.code).toBe("42501");
      expect((await karar(yonetici, itirazId, "surdur")).error).toBeNull();
    });

    it("yönetici yazışmayı yalnızca itiraz varsa ve kayda geçerek okur", async () => {
      const id = await anlasmaAc("uretimde");
      const { data: sohbet } = await admin
        .from("sohbetler")
        .insert({ anlasma_id: id, alici_id: alici.id, saglayici_id: saglayici.id })
        .select("id")
        .single()
        .throwOnError();
      const adet = YAZISMA_SAYFA_BOYU + 3;
      await admin
        .from("mesajlar")
        .insert(
          Array.from({ length: adet }, (_, sira) => ({
            sohbet_id: sohbet.id,
            gonderen_id: sira % 2 ? alici.id : saglayici.id,
            icerik: `Mesaj ${sira}`,
          })),
        )
        .throwOnError();

      const tablodan = async () => [
        (await yonetici.istemci.from("sohbetler").select("id").eq("id", sohbet.id)).data,
        (await yonetici.istemci.from("mesajlar").select("id").eq("sohbet_id", sohbet.id)).data,
      ];
      expect(await tablodan()).toEqual([[], []]);
      // Tabloya doğrudan yazılan, siparişi durdurmayan itiraz erişim açmaz.
      const { data: olaysiz } = await alici.istemci
        .from("itirazlar")
        .insert({ anlasma_id: id, acan_id: alici.id, gerekce: GEREKCE })
        .select("id")
        .single()
        .throwOnError();
      await expect(
        itirazYazismasi(yonetici.istemci, { itirazId: olaysiz.id, imlec: null }),
      ).rejects.toThrow();

      expect((await itirazAc(alici, id)).error).toBeNull();
      const { id: itirazId } = await itirazOku(id);
      expect(await tablodan()).toEqual([[], []]);
      for (const hesap of [alici, saglayici, disari]) {
        await expect(itirazYazismasi(hesap.istemci, { itirazId, imlec: null })).rejects.toThrow();
      }

      const ilk = await itirazYazismasi(yonetici.istemci, { itirazId, imlec: null });
      expect(ilk.mesajlar).toHaveLength(YAZISMA_SAYFA_BOYU);
      const ikinci = await itirazYazismasi(yonetici.istemci, { itirazId, imlec: imlecOku(ilk.sonraki) });
      expect(ikinci.mesajlar).toHaveLength(3);
      expect(ikinci.sonraki).toBeNull();
      expect(new Set([...ilk.mesajlar, ...ikinci.mesajlar].map((mesaj) => mesaj.id)).size).toBe(adet);

      const { data: kayit } = await yonetici.istemci
        .from("islem_kaydi")
        .select("yapan_id, ayrinti")
        .eq("eylem", "yazisma_okundu")
        .eq("hedef_id", itirazId);
      expect(kayit).toEqual(Array(2).fill({ yapan_id: yonetici.id, ayrinti: { anlasma_id: id } }));
    });

    it("ekler özeldir: tarafı yükler, taraflar ve itirazda yönetici açar", async () => {
      const id = await anlasmaAc("uretimde");
      const depo = (hesap: Hesap) => hesap.istemci.storage.from("itiraz-ekleri");
      const yukle = (hesap: Hesap, yol: string, govde: Uint8Array = PDF, contentType = "application/pdf") =>
        depo(hesap).upload(yol, govde, { contentType });
      const yol = `${alici.id}/${id}/${randomUUID()}.pdf`;
      ekler.push(yol);
      expect((await yukle(alici, yol)).error).toBeNull();

      expect((await yukle(disari, `${disari.id}/${id}/${randomUUID()}.pdf`)).error).not.toBeNull();
      expect((await yukle(saglayici, `${alici.id}/${id}/${randomUUID()}.pdf`)).error).not.toBeNull();
      const metin = `${alici.id}/${id}/${randomUUID()}.txt`;
      expect((await yukle(alici, metin, PDF, "text/plain")).error).not.toBeNull();
      const buyuk = new Uint8Array(5 * 1024 * 1024 + 1);
      expect((await yukle(alici, `${alici.id}/${id}/${randomUUID()}.pdf`, buyuk)).error).not.toBeNull();

      const acilir = async (hesap: Hesap) =>
        Boolean((await depo(hesap).createSignedUrl(yol, 60)).data?.signedUrl);
      expect(await acilir(yonetici)).toBe(false);
      // Başka anlaşmanın ya da karşı tarafın klasöründeki dosya itiraza bağlanamaz.
      // Yüklenmemiş dosya da bağlanamaz: sonradan eklenen kanıt baştan varmış gibi görünürdü.
      for (const kotu of [
        `${alici.id}/${randomUUID()}/${randomUUID()}.pdf`,
        `${saglayici.id}/${id}/${randomUUID()}.pdf`,
        `${alici.id}/${id}/${randomUUID()}.pdf`,
      ]) {
        expect((await itirazAc(alici, id, kotu)).error?.code).toBe("42501");
        expect((await oku(id)).durum).toBe("uretimde");
      }
      expect((await itirazAc(alici, id, yol)).error).toBeNull();
      expect((await itirazOku(id)).ek_yolu).toBe(yol);
      expect(await acilir(saglayici)).toBe(true);
      expect(await acilir(yonetici)).toBe(true);
      expect(await acilir(disari)).toBe(false);
      const { data } = await admin.storage.from("itiraz-ekleri").download(yol);
      expect(data).not.toBeNull();
      await depo(alici).remove([yol]);
      expect((await admin.storage.from("itiraz-ekleri").download(yol)).data).not.toBeNull();
    });

    it("yönetici listesi bölümleri ayırır; bekleyenler eskiden yeniye sayfalanır", async () => {
      const kimlikler: string[] = [];
      for (let sira = 0; sira < ITIRAZ_SAYFA_BOYU + 2; sira++) {
        const id = await anlasmaAc("uretimde");
        await itirazAc(alici, id);
        kimlikler.push((await itirazOku(id)).id);
      }
      expect((await karar(yonetici, kimlikler[0], "surdur")).error).toBeNull();

      const hepsi = async (bolum: "bekleyen" | "kararli") => {
        const sonuc: string[] = [];
        let imlec: string | null = null;
        do {
          const sayfa: Awaited<ReturnType<typeof itirazListesi>> = await itirazListesi(
            yonetici.istemci,
            { bolum, imlec: imlecOku(imlec) },
          );
          expect(sayfa.itirazlar.length).toBeLessThanOrEqual(ITIRAZ_SAYFA_BOYU);
          sonuc.push(...sayfa.itirazlar.map(({ id }) => id));
          imlec = sayfa.sonraki;
        } while (imlec);
        expect(new Set(sonuc).size).toBe(sonuc.length);
        return sonuc;
      };
      const bekleyen = await hepsi("bekleyen");
      expect(bekleyen.filter((id) => kimlikler.includes(id))).toEqual(kimlikler.slice(1));
      expect((await hepsi("kararli"))[0]).toBe(kimlikler[0]);
      // Yönetici olmayan yalnızca tarafı olduğu itirazları görür.
      expect((await itirazListesi(disari.istemci, { bolum: "bekleyen", imlec: null })).itirazlar).toEqual([]);
    });

    it("karar veren yöneticinin hesabı silinebilir; karar kalır", async () => {
      const gecici = await hesapAc(null);
      await rolVer(gecici.id, "yonetici");
      const id = await anlasmaAc("uretimde");
      await itirazAc(alici, id);
      expect((await karar(gecici, (await itirazOku(id)).id, "surdur")).error).toBeNull();
      expect((await admin.auth.admin.deleteUser(gecici.id)).error).toBeNull();
      expect(await itirazOku(id)).toMatchObject({ sonuc: "surdur", durum: "karara_baglandi" });
    });
  });

  it("kapora bildirimi itirazdan önceki adıma döner ve kapora yeniden onaylanabilir", async () => {
    const id = await anlasmaAc();
    await alici.istemci
      .rpc("kapora_gonder", {
        p_anlasma_id: id,
        p_surum: (await oku(id)).guncellenme,
        p_gonderim_tarihi: gunYaz(new Date()),
      })
      .throwOnError();
    await saglayici.istemci
      .rpc("itiraz_ac", {
        p_anlasma_id: id,
        p_surum: (await oku(id)).guncellenme,
        p_neden: "kapora",
        p_aciklama: GEREKCE,
      })
      .throwOnError();
    const [itiraz] = await anlasmaItirazlari(admin, id);
    await yonetici.istemci
      .rpc("itiraz_karar_ver", { p_itiraz_id: itiraz.id, p_sonuc: "surdur", p_gerekce: GEREKCE })
      .throwOnError();
    const { error } = await saglayici.istemci.rpc("anlasma_ilerlet", {
      p_anlasma_id: id,
      p_yeni: "kapora_onaylandi",
      p_surum: (await oku(id)).guncellenme,
    });
    expect(error).toBeNull();
  });
});
