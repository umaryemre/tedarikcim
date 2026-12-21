import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bildirimListesi, okunmamisSayisi } from "@/lib/bildirim/liste";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { MESAJ_SAYFA_BOYU, mesajSayfasi, sohbetListesi } from "@/lib/mesaj/liste";
import { GIZLENDI, iletisimMaskele } from "@/lib/mesaj/maskeleme";
import { NUMARA_OLMAYANLAR, NUMARALAR } from "@/lib/mesaj/maskeleme.ornekler";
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

/** Sağlayıcının oturumuyla verilmiş, karar bekleyen teklif. */
async function teklifVer(alici: Hesap, saglayici: Hesap) {
  const gonderiId = await ilanAc(alici.id);
  const { data, error } = await saglayici.istemci
    .from("teklifler")
    .insert({
      gonderi_id: gonderiId,
      veren_id: saglayici.id,
      birim_fiyat_kurus: 1000,
      en_az_adet: 1,
      sure_gun: 10,
    })
    .select("id, guncellenme")
    .single();
  if (error) throw new Error(error.message);
  return { gonderiId, teklifId: data.id, surum: data.guncellenme };
}

async function sohbetAc(kisi: Hesap, teklifId: string) {
  const { data, error } = await kisi.istemci.rpc("sohbet_ac", { p_teklif_id: teklifId });
  if (error) throw new Error(error.message);
  return data;
}

const yaz = (kisi: Hesap, sohbetId: string, icerik: string, id = randomUUID()) =>
  kisi.istemci
    .from("mesajlar")
    .insert({ id, sohbet_id: sohbetId, gonderen_id: kisi.id, icerik })
    .select("id, icerik")
    .single();

const bildirimler = async (kisi: Hesap) =>
  (await bildirimListesi(kisi.istemci, { kullaniciId: kisi.id, imlec: null })).bildirimler;

async function baglantisi(id: string) {
  const { data } = await admin.from("bildirimler").select("baglanti").eq("id", id).single();
  return data!.baglanti;
}

describe("mesajlaşma ve bildirim", () => {
  let alici: Hesap;
  let saglayici: Hesap;
  let disari: Hesap;
  let yonetici: Hesap;

  beforeAll(async () => {
    [alici, saglayici, disari, yonetici] = await Promise.all([
      hesapAc("alici", { ad_soyad: "Ayşe Alıcı" }),
      hesapAc("uretici"),
      hesapAc("uretici"),
      hesapAc("alici"),
    ]);
    await rolVer(yonetici.id, "yonetici");
    await firmaAc(saglayici.id, true, "Mesaj Test Üretim A.Ş.");
  });

  afterAll(hesaplariSil);

  describe("numara gizleme", () => {
    it("veritabanı işlevi, sunucudaki saf işlevle aynı sonucu verir", async () => {
      const ornekler = [...NUMARALAR, ...NUMARA_OLMAYANLAR];
      // Rastgele karışımlar: iki düzenli ifade motoru ayrışırsa burada görülür.
      const parcalar = ["0", "5", "53", "532", "0532", "+90", "90", "123", "45", "67", "1.250", "TR", "212", " ", "-", ".", ",", "(", ")", "adet", "\u00a0", "05.12.2026", "0006"];
      let tohum = 42;
      const rastgele = (n: number) => (tohum = (tohum * 1103515245 + 12345) % 2147483648) % n;
      const karisim = Array.from({ length: 400 }, () =>
        Array.from({ length: 4 + rastgele(14) }, () => parcalar[rastgele(parcalar.length)]).join(""),
      );
      const metinler = [...ornekler, ...karisim];
      const ayirac = "\n|||\n";
      const { data, error } = await admin.rpc("iletisim_maskele", { p_metin: metinler.join(ayirac) });
      expect(error).toBeNull();
      expect(data!.split(ayirac)).toEqual(metinler.map(iletisimMaskele));
    });

    it("işlev istemciye kapalıdır", async () => {
      const { error } = await alici.istemci.rpc("iletisim_maskele", { p_metin: "x" });
      expect(error?.code).toBe("42501");
    });

    it("API'ye doğrudan yazılan numara da kayıttan önce gizlenir; anlaşmadan sonra gizlenmez", async () => {
      const { teklifId, surum } = await teklifVer(alici, saglayici);
      const sohbetId = await sohbetAc(saglayici, teklifId);
      const metin = "500 adet 12,50 TL, 0532 123 45 67, TR33 0006 1005 1978 6457 8413 26";
      const once = await yaz(saglayici, sohbetId, metin);
      expect(once.data?.icerik).toBe(`500 adet 12,50 TL, ${GIZLENDI}, ${GIZLENDI}`);

      const kabul = await alici.istemci.rpc("teklif_kabul", { p_teklif_id: teklifId, p_surum: surum });
      expect(kabul.error).toBeNull();
      const { data: sohbet } = await alici.istemci
        .from("sohbetler")
        .select("anlasma_id")
        .eq("id", sohbetId)
        .single();
      expect(sohbet!.anlasma_id).toBe(kabul.data);

      const sonra = await yaz(saglayici, sohbetId, metin);
      expect(sonra.data?.icerik).toBe(metin);
      // Eski mesajdaki numara sonradan da açılmaz.
      const { mesajlar } = await mesajSayfasi(alici.istemci, { sohbetId, imlec: null });
      expect(mesajlar[0].icerik).toContain(GIZLENDI);
    });
  });

  describe("sohbet açma", () => {
    it("iki taraf aynı sohbeti açar; adlar ve başlık kopyalanır", async () => {
      const { teklifId } = await teklifVer(alici, saglayici);
      const [bir, iki] = await Promise.all([sohbetAc(alici, teklifId), sohbetAc(saglayici, teklifId)]);
      expect(bir).toBe(iki);
      const { data } = await saglayici.istemci
        .from("sohbetler")
        .select("alici_id, saglayici_id, alici_ad, saglayici_ad, baslik, anlasma_id")
        .eq("id", bir)
        .single();
      expect(data).toEqual({
        alici_id: alici.id,
        saglayici_id: saglayici.id,
        alici_ad: "Ayşe Alıcı",
        saglayici_ad: "Mesaj Test Üretim A.Ş.",
        baslik: "Test için 500 adet kumaş çanta",
        anlasma_id: null,
      });
    });

    it("ilgisiz firma, yönetici ve ziyaretçi açamaz", async () => {
      const { teklifId } = await teklifVer(alici, saglayici);
      for (const istemci of [disari.istemci, yonetici.istemci, ziyaretci()]) {
        const { error } = await istemci.rpc("sohbet_ac", { p_teklif_id: teklifId });
        expect(error?.code).toBe("42501");
      }
    });

    it("kapanan teklifte yeni sohbet açılmaz, var olan sürer", async () => {
      const kapali = await teklifVer(alici, saglayici);
      await alici.istemci.rpc("teklif_reddet", { p_teklif_id: kapali.teklifId });
      const { error } = await alici.istemci.rpc("sohbet_ac", { p_teklif_id: kapali.teklifId });
      expect(error?.code).toBe("SH001");

      const acik = await teklifVer(alici, saglayici);
      const sohbetId = await sohbetAc(alici, acik.teklifId);
      await alici.istemci.rpc("teklif_reddet", { p_teklif_id: acik.teklifId });
      expect(await sohbetAc(saglayici, acik.teklifId)).toBe(sohbetId);
    });
  });

  describe("mesajlar", () => {
    it("aynı kimlikle yeniden gönderilen mesaj ikinci kez yazılmaz", async () => {
      const { teklifId } = await teklifVer(alici, saglayici);
      const sohbetId = await sohbetAc(alici, teklifId);
      const id = randomUUID();
      expect((await yaz(alici, sohbetId, "Merhaba", id)).error).toBeNull();
      expect((await yaz(alici, sohbetId, "Merhaba", id)).error?.code).toBe("23505");
      const { mesajlar } = await mesajSayfasi(alici.istemci, { sohbetId, imlec: null });
      expect(mesajlar).toHaveLength(1);
    });

    it("sondan başa, 50'şer sayfalanır; satır atlanmaz ve yinelenmez", async () => {
      const { teklifId } = await teklifVer(alici, saglayici);
      const sohbetId = await sohbetAc(alici, teklifId);
      // Hepsinin zamanı aynıdır; sıra kimlikle belirlenir. Bir saat öncesi, dakikalık sınırı doldurmaz.
      const olusturulma = new Date(Date.now() - 3_600_000).toISOString();
      const { error } = await admin.from("mesajlar").insert(
        Array.from({ length: 120 }, (_, sira) => ({
          sohbet_id: sohbetId,
          gonderen_id: alici.id,
          icerik: `Mesaj ${sira}`,
          olusturulma,
        })),
      );
      expect(error).toBeNull();
      const gorulen: string[] = [];
      const boylar: number[] = [];
      let imlec: string | null = null;
      do {
        const sayfa = await mesajSayfasi(saglayici.istemci, { sohbetId, imlec: imlecOku(imlec) });
        gorulen.push(...sayfa.mesajlar.map(({ id }) => id));
        boylar.push(sayfa.mesajlar.length);
        imlec = sayfa.sonraki;
      } while (imlec);
      expect(boylar).toEqual([MESAJ_SAYFA_BOYU, MESAJ_SAYFA_BOYU, 20]);
      expect(new Set(gorulen).size).toBe(120);
    });

    it("dakikada 30 mesajdan sonrası reddedilir, eşzamanlı istekte de", async () => {
      const hizli = await hesapAc("alici");
      const { teklifId } = await teklifVer(hizli, saglayici);
      const sohbetId = await sohbetAc(hizli, teklifId);
      const sonuclar = await Promise.all(
        Array.from({ length: 34 }, (_, sira) => yaz(hizli, sohbetId, `Hızlı ${sira}`)),
      );
      expect(sonuclar.filter(({ error }) => !error)).toHaveLength(30);
      expect(sonuclar.filter(({ error }) => error?.code === "PT429")).toHaveLength(4);
    });
  });

  describe("sohbet listesi", () => {
    it("boş sohbet görünmez; son mesaj ve okunmamış sayısı gelir; yönetici başkasınınkini listelemez", async () => {
      const kisi = await hesapAc("alici");
      const { teklifId } = await teklifVer(kisi, saglayici);
      const sohbetId = await sohbetAc(kisi, teklifId);
      const oku = (k: Hesap) => sohbetListesi(k.istemci, { kullaniciId: k.id, imlec: null });
      expect((await oku(kisi)).sohbetler).toEqual([]);

      await yaz(saglayici, sohbetId, "Birinci");
      await yaz(saglayici, sohbetId, "İkinci");
      await yaz(kisi, sohbetId, "Yanıt");
      const { sohbetler } = await oku(kisi);
      expect(sohbetler).toHaveLength(1);
      expect(sohbetler[0]).toMatchObject({
        id: sohbetId,
        okunmamis: 2,
        son: { gonderen_id: kisi.id, icerik: "Yanıt" },
      });
      expect((await oku(yonetici)).sohbetler).toEqual([]);
      expect((await oku(disari)).sohbetler).toEqual([]);
    });
  });

  describe("bildirimler", () => {
    it("yeni teklif ilan sahibine, ret teklifi verene gider", async () => {
      const { gonderiId, teklifId } = await teklifVer(alici, saglayici);
      const [yeni] = await bildirimler(alici);
      expect(yeni).toMatchObject({
        tur: "yeni_teklif",
        baslik: "Test için 500 adet kumaş çanta",
        govde: "Mesaj Test Üretim A.Ş.",
        okundu: false,
      });
      expect(await baglantisi(yeni.id)).toBe(`/gonderi/${gonderiId}/teklifler`);

      await alici.istemci.rpc("teklif_reddet", { p_teklif_id: teklifId, p_neden: "Süre uzun" });
      const [ret] = await bildirimler(saglayici);
      expect(ret).toMatchObject({ tur: "teklif_ret", govde: "Süre uzun" });
      expect(await baglantisi(ret.id)).toBe(`/tekliflerim?teklif=${teklifId}`);
    });

    it("kabul ve durum değişikliği yalnızca karşı tarafa gider", async () => {
      const kisi = await hesapAc("alici");
      const { teklifId, surum } = await teklifVer(kisi, saglayici);
      const { data: anlasmaId } = await kisi.istemci.rpc("teklif_kabul", {
        p_teklif_id: teklifId,
        p_surum: surum,
      });
      const [kabul] = await bildirimler(saglayici);
      expect(kabul.tur).toBe("teklif_kabul");
      expect(await baglantisi(kabul.id)).toBe(`/anlasmalar/${anlasmaId}`);

      const { data: anlasma } = await kisi.istemci
        .from("anlasmalar")
        .select("guncellenme")
        .eq("id", anlasmaId!)
        .single();
      const iptal = await saglayici.istemci.rpc("anlasma_ilerlet", {
        p_anlasma_id: anlasmaId!,
        p_yeni: "iptal",
        p_surum: anlasma!.guncellenme,
        p_aciklama: "Makinemiz arızalandı.",
      });
      expect(iptal.error).toBeNull();
      expect((await bildirimler(kisi)).map(({ tur }) => tur)).toEqual(["iptal", "yeni_teklif"]);
      expect((await bildirimler(kisi))[0].govde).toBe("Makinemiz arızalandı.");
      expect((await bildirimler(saglayici))[0].id).toBe(kabul.id);
    });

    it("okunmamış mesajlar sohbet başına tek bildirimdir; açık sohbet sayaçtan düşülebilir", async () => {
      const kisi = await hesapAc("alici");
      const { teklifId } = await teklifVer(kisi, saglayici);
      const sohbetId = await sohbetAc(saglayici, teklifId);
      await yaz(saglayici, sohbetId, "Bir");
      await yaz(saglayici, sohbetId, "İki");
      const mesajli = (await bildirimler(kisi)).filter(({ tur }) => tur === "yeni_mesaj");
      expect(mesajli).toHaveLength(1);
      expect(mesajli[0].govde).toBe("Mesaj Test Üretim A.Ş.");
      expect(await okunmamisSayisi(kisi.istemci, kisi.id)).toBe(2);
      expect(await okunmamisSayisi(kisi.istemci, kisi.id, `/mesajlar/${sohbetId}`)).toBe(1);

      await kisi.istemci
        .from("bildirimler")
        .update({ okundu: true })
        .eq("kullanici_id", kisi.id)
        .eq("okundu", false);
      expect(await okunmamisSayisi(kisi.istemci, kisi.id)).toBe(0);
      await yaz(saglayici, sohbetId, "Üç");
      expect(await okunmamisSayisi(kisi.istemci, kisi.id)).toBe(1);
    });
  });

  describe("canlı kanal", () => {
    /** Kanala bağlanır, dinleme başlayınca döner; gelen satırları biriktirir. */
    async function dinle(istemci: Hesap["istemci"], tablo: "mesajlar" | "bildirimler", filter?: string) {
      const gelen: Record<string, unknown>[] = [];
      await istemci.realtime.setAuth();
      const kanal = istemci.channel(`test:${randomUUID()}`);
      await new Promise<void>((tamam, hata) => {
        const sure = setTimeout(() => hata(new Error("Realtime dinlemesi başlamadı.")), 20_000);
        kanal
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: tablo, ...(filter && { filter }) },
            (olay) => gelen.push(olay.new),
          )
          .on("system", {}, ({ extension, status, message }: Record<string, string>) => {
            if (extension !== "postgres_changes") return;
            clearTimeout(sure);
            if (status === "ok") tamam();
            else hata(new Error(`Dinleme reddedildi: ${message}`));
          })
          .subscribe();
      });
      return { gelen, birak: () => istemci.removeChannel(kanal) };
    }

    it("mesajı taraflar anında alır; ilgisiz kullanıcı alamaz", async () => {
      const { teklifId } = await teklifVer(alici, saglayici);
      const sohbetId = await sohbetAc(alici, teklifId);
      const suzgec = `sohbet_id=eq.${sohbetId}`;
      const [taraf, yabanci, suzgecsiz, yabanciBildirim] = await Promise.all([
        dinle(saglayici.istemci, "mesajlar", suzgec),
        dinle(disari.istemci, "mesajlar", suzgec),
        dinle(disari.istemci, "mesajlar"),
        dinle(disari.istemci, "bildirimler", `kullanici_id=eq.${saglayici.id}`),
      ]);
      expect((await yaz(alici, sohbetId, "Canlı 0532 123 45 67")).error).toBeNull();
      await expect.poll(() => taraf.gelen.length, { timeout: 10_000 }).toBe(1);
      // Kanaldan giden satırda da numara gizlidir.
      expect(taraf.gelen[0]).toMatchObject({ gonderen_id: alici.id, icerik: `Canlı ${GIZLENDI}` });
      // Tarafa ulaşan olay diğer dinleyicilere de aynı anda dağıtılırdı.
      await new Promise((tamam) => setTimeout(tamam, 1500));
      for (const dinleyen of [yabanci, suzgecsiz, yabanciBildirim]) {
        expect(dinleyen.gelen).toEqual([]);
      }
      await Promise.all(
        [taraf, yabanci, suzgecsiz, yabanciBildirim].map(({ birak }) => birak()),
      );
    });

    it("oturumsuz ziyaretçinin dinleme isteği baştan reddedilir", async () => {
      const acik = ziyaretci();
      await expect(dinle(acik, "mesajlar", `sohbet_id=eq.${randomUUID()}`)).rejects.toThrow(
        "Dinleme reddedildi",
      );
      await acik.removeAllChannels();
    });
  });
});
