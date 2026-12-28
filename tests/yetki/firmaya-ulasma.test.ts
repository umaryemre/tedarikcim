import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { firmaAc, hesapAc, hesaplariSil, ilanAc, rolVer, sunucu, ziyaretci, type Hesap } from "./yardimci";

const admin = sunucu();

const iste = (kisi: Pick<Hesap, "istemci">, gonderi: string, firma: string) =>
  kisi.istemci.rpc("teklif_iste", { p_gonderi_id: gonderi, p_firma_id: firma });
const sohbetAc = (kisi: Pick<Hesap, "istemci">, firma: string) =>
  kisi.istemci.rpc("firma_sohbeti_ac", { p_firma_id: firma });
const yaz = (kisi: Hesap, sohbetId: string, icerik = "Merhaba") =>
  kisi.istemci
    .from("mesajlar")
    .insert({ id: randomUUID(), sohbet_id: sohbetId, gonderen_id: kisi.id, icerik })
    .select("icerik")
    .single();
const bildirimler = async (kisi: Hesap, tur: string) =>
  (await admin.from("bildirimler").select("baslik, govde, baglanti").eq("kullanici_id", kisi.id).eq("tur", tur)).data;

describe("firma sayfasından ulaşma", () => {
  let alici: Hesap;
  let uretici: Hesap;
  let toptanci: Hesap;
  let disari: Hesap;
  let yonetici: Hesap;
  let askida: Hesap;
  let ureticiFirma: string;
  let toptanciFirma: string;
  let aliciFirma: string;
  let askidaFirma: string;

  beforeAll(async () => {
    [alici, uretici, toptanci, disari, yonetici, askida] = await Promise.all([
      hesapAc("alici", { ad_soyad: "Ayşe Alıcı" }),
      hesapAc("uretici"),
      hesapAc("toptanci"),
      hesapAc("alici"),
      hesapAc(null),
      hesapAc("uretici"),
    ]);
    await rolVer(yonetici.id, "yonetici");
    ureticiFirma = await firmaAc(uretici.id, false, "Ulaşma Üretim A.Ş.");
    toptanciFirma = await firmaAc(toptanci.id, true, "Ulaşma Toptan A.Ş.");
    aliciFirma = await firmaAc(disari.id, true, "Ulaşma Mağaza A.Ş.");
    askidaFirma = await firmaAc(askida.id, true, "Ulaşma Askıda A.Ş.");
    await admin
      .from("profiller")
      .update({ askiya_alinma: new Date().toISOString(), aski_gerekcesi: "Deneme gerekçesi" })
      .eq("id", askida.id)
      .throwOnError();
  });
  afterAll(hesaplariSil);

  it("firmanın teklif verebileceği türler role göredir; ulaşılamayan firmada boştur", async () => {
    const turler = async (kisi: Hesap, firma: string) =>
      (await kisi.istemci.rpc("firma_talep_turleri", { p_firma_id: firma })).data;
    expect(await turler(alici, ureticiFirma)).toEqual(["uretim_talebi"]);
    expect(await turler(alici, toptanciFirma)).toEqual(["toptan_alim"]);
    expect(await turler(alici, aliciFirma)).toEqual([]);
    expect(await turler(alici, askidaFirma)).toEqual([]);
    expect(await turler(alici, randomUUID())).toEqual([]);
    expect(await turler(uretici, ureticiFirma)).toEqual([]);
    const { error } = await ziyaretci().rpc("firma_talep_turleri", { p_firma_id: ureticiFirma });
    expect(error?.code).toBe("42501");
  });

  describe("teklif isteği", () => {
    it("firmaya tek bildirim gider; yinelenen istek ikincisini doğurmaz", async () => {
      const talep = await ilanAc(alici.id, { baslik: "İstekli kumaş çanta" });
      expect((await iste(alici, talep, ureticiFirma)).error).toBeNull();
      expect((await iste(alici, talep, ureticiFirma)).error).toBeNull();
      expect(await bildirimler(uretici, "teklif_istegi")).toEqual([
        { baslik: "İstekli kumaş çanta", govde: "Ayşe Alıcı", baglanti: `/gonderi/${talep}` },
      ]);
    });

    it("isteği yalnızca talebin sahibi ve firma okur; doğrudan yazılamaz", async () => {
      const talep = await ilanAc(alici.id);
      await iste(alici, talep, ureticiFirma);
      const oku = async (kisi: Hesap) =>
        (await kisi.istemci.from("teklif_istekleri").select("id").eq("gonderi_id", talep)).data;
      expect(await oku(alici)).toHaveLength(1);
      expect(await oku(uretici)).toHaveLength(1);
      for (const kisi of [toptanci, disari, yonetici]) expect(await oku(kisi)).toEqual([]);
      const { error } = await alici.istemci
        .from("teklif_istekleri")
        .insert({ gonderi_id: talep, firma_id: toptanciFirma });
      expect(error?.code).toBe("42501");
    });

    it("başkasının talebi, kapalı talep, uymayan tür ve ulaşılamayan firma reddedilir", async () => {
      const talep = await ilanAc(alici.id);
      const kapali = await ilanAc(alici.id, { durum: "kapandi" });
      expect((await iste(disari, talep, ureticiFirma)).error?.code).toBe("42501");
      expect((await iste({ istemci: ziyaretci() }, talep, ureticiFirma)).error?.code).toBe("42501");
      expect((await iste(alici, talep, askidaFirma)).error?.code).toBe("42501");
      expect((await iste(alici, kapali, ureticiFirma)).error?.code).toBe("TI001");
      expect((await iste(alici, talep, toptanciFirma)).error?.code).toBe("TI001");
    });

    it("doğrulanmamış firmadan, göremeyeceği talep için istenemez", async () => {
      const uretim = await ilanAc(alici.id, { gorunurluk: "dogrulanmis" });
      const alim = await ilanAc(alici.id, { gorunurluk: "dogrulanmis", tur: "toptan_alim" });
      expect((await iste(alici, uretim, ureticiFirma)).error?.code).toBe("TI002");
      expect((await iste(alici, alim, toptanciFirma)).error).toBeNull();
    });
  });

  describe("doğrudan sohbet", () => {
    it("iki taraf aynı sohbette yazışır; ilgisiz kişi ve yönetici okuyamaz", async () => {
      const { data: id, error } = await sohbetAc(alici, ureticiFirma);
      expect(error).toBeNull();
      expect((await sohbetAc(alici, ureticiFirma)).data).toBe(id);
      const { data: sohbet } = await uretici.istemci
        .from("sohbetler")
        .select("baslik, alici_ad, saglayici_ad, teklif_id, anlasma_id, firma_id")
        .eq("id", id!)
        .single();
      expect(sohbet).toEqual({
        baslik: "Doğrudan mesaj",
        alici_ad: "Ayşe Alıcı",
        saglayici_ad: "Ulaşma Üretim A.Ş.",
        teklif_id: null,
        anlasma_id: null,
        firma_id: ureticiFirma,
      });

      expect((await yaz(alici, id!, "Beni arayın: 0532 123 45 67")).data?.icerik).toBe("Beni arayın: [gizlendi]");
      expect(await bildirimler(uretici, "yeni_mesaj")).toEqual([
        { baslik: "Doğrudan mesaj", govde: "Ayşe Alıcı", baglanti: `/mesajlar/${id}` },
      ]);
      expect((await yaz(uretici, id!)).error).toBeNull();
      for (const kisi of [disari, yonetici]) {
        expect((await kisi.istemci.from("sohbetler").select("id").eq("id", id!)).data).toEqual([]);
        expect((await kisi.istemci.from("mesajlar").select("id").eq("sohbet_id", id!)).data).toEqual([]);
        expect((await yaz(kisi, id!)).error?.code).toBe("42501");
      }
    });

    it("karşı taraf yanıtlayana kadar en fazla 5 mesaj yazılır", async () => {
      const { data: id } = await sohbetAc(alici, toptanciFirma);
      for (let i = 0; i < 5; i++) expect((await yaz(alici, id!)).error).toBeNull();
      expect((await yaz(alici, id!)).error?.code).toBe("MS001");
      expect((await yaz(toptanci, id!)).error).toBeNull();
      expect((await yaz(alici, id!)).error).toBeNull();
    });

    it("iki firma birbirine yazınca tek sohbet olur", async () => {
      const { data: id } = await sohbetAc(uretici, toptanciFirma);
      expect((await sohbetAc(toptanci, ureticiFirma)).data).toBe(id);
    });

    it("kendi firmasına, askıdaki ya da teklif vermeyen firmaya, yönetici ve ziyaretçi olarak açılamaz", async () => {
      for (const [kisi, firma] of [
        [uretici, ureticiFirma],
        [alici, askidaFirma],
        [alici, aliciFirma],
        [alici, randomUUID()],
        [yonetici, ureticiFirma],
        [{ istemci: ziyaretci() }, ureticiFirma],
      ] as const) {
        expect((await sohbetAc(kisi, firma)).error?.code).toBe("42501");
      }
      expect((await sohbetAc(askida, ureticiFirma)).error?.code).toBe("AH001");
    });

    it("sohbet satırı hem firmaya hem teklife bağlanamaz", async () => {
      const { error } = await admin
        .from("sohbetler")
        .insert({ alici_id: disari.id, saglayici_id: uretici.id, firma_id: ureticiFirma, teklif_id: randomUUID() });
      expect(error?.code).toBe("23514");
    });
  });
});
