import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { gunYaz } from "@/lib/bicim";
import { kisitIletisi } from "@/lib/etiketler";
import type { Database } from "@/lib/supabase/veritabani";
import { gunEkle } from "@/lib/teklif/kurallar";
import { karsilastirma, verilenTeklifler } from "@/lib/teklif/liste";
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
const bugun = gunYaz(new Date());
type YeniTeklif = Database["public"]["Tables"]["teklifler"]["Insert"];

const satir = (gonderi_id: string, veren_id: string, ek: Partial<YeniTeklif> = {}): YeniTeklif => ({
  gonderi_id,
  veren_id,
  birim_fiyat_kurus: 10000,
  en_az_adet: 100,
  sure_gun: 20,
  ...ek,
});

/** Firmanın kendi oturumuyla teklif verir. */
async function teklifVer(hesap: Hesap, gonderiId: string, ek: Partial<YeniTeklif> = {}) {
  const { data, error } = await hesap.istemci
    .from("teklifler")
    .insert(satir(gonderiId, hesap.id, ek))
    .select("id, guncellenme")
    .single();
  if (error) throw new Error(`Teklif verilemedi: ${error.message}`);
  return data;
}

const kabulEt = (hesap: Hesap, teklif: { id: string; guncellenme: string }) =>
  hesap.istemci.rpc("teklif_kabul", { p_teklif_id: teklif.id, p_surum: teklif.guncellenme });

async function durumlar(...kimlikler: string[]) {
  const { data } = await admin.from("teklifler").select("id, durum, ret_nedeni").in("id", kimlikler);
  return kimlikler.map((id) => data!.find((teklif) => teklif.id === id)!.durum);
}

async function parcaEkle(gonderiId: string, ad: string, adet: number) {
  const { data } = await admin
    .from("gonderi_parcalari")
    .insert({ gonderi_id: gonderiId, ad, adet })
    .select("id")
    .single();
  return data!.id;
}

async function anlasmaSayisi(gonderiId: string) {
  const { count } = await admin
    .from("anlasmalar")
    .select("id", { count: "exact", head: true })
    .eq("gonderi_id", gonderiId);
  return count;
}

describe("teklif", () => {
  let alici: Hesap;
  let baskaAlici: Hesap;
  let ureticiler: Hesap[];
  let toptanci: Hesap;

  beforeAll(async () => {
    [alici, baskaAlici] = [await hesapAc("alici"), await hesapAc("alici")];
    ureticiler = [await hesapAc("uretici"), await hesapAc("uretici"), await hesapAc("uretici")];
    toptanci = await hesapAc("toptanci");
    for (const [sira, { id }] of ureticiler.entries()) await firmaAc(id, true, `Üretici ${sira + 1} A.Ş.`);
    await admin.from("firmalar").update({ kapora_orani: 50 }).eq("sahip_id", ureticiler[1].id);
  });

  afterAll(hesaplariSil);

  describe("teklif verme", () => {
    it("üretim talebine yalnızca üretici, toptan alıma yalnızca toptancı teklif verir", async () => {
      const uretim = await ilanAc(alici.id);
      const toptan = await ilanAc(alici.id, { tur: "toptan_alim" });
      const dene = (hesap: Hesap, ilan: string) =>
        hesap.istemci.from("teklifler").insert(satir(ilan, hesap.id));
      expect((await dene(ureticiler[0], uretim)).error).toBeNull();
      expect((await dene(toptanci, toptan)).error).toBeNull();
      expect((await dene(toptanci, uretim)).error?.code).toBe("42501");
      expect((await dene(ureticiler[0], toptan)).error?.code).toBe("42501");
    });

    it("kendi talebine, kapalı ilana ve stok ilanına teklif verilemez", async () => {
      const ikiRollu = await hesapAc("alici");
      await rolVer(ikiRollu.id, "uretici");
      const kendi = await ilanAc(ikiRollu.id);
      const kapali = await ilanAc(alici.id, { durum: "kapandi" });
      const stok = await ilanAc(toptanci.id, { tur: "stok_ilani" });
      for (const ilan of [kendi, kapali, stok]) {
        const { error } = await ikiRollu.istemci.from("teklifler").insert(satir(ilan, ikiRollu.id));
        expect(error?.code).toBe("42501");
      }
    });

    it("aynı kapsama ikinci bekleyen teklif verilemez, başka parçaya verilir", async () => {
      const ilan = await ilanAc(alici.id);
      const [a, b] = [await parcaEkle(ilan, "Gövde", 500), await parcaEkle(ilan, "Kapak", 300)];
      await teklifVer(ureticiler[0], ilan);
      await teklifVer(ureticiler[0], ilan, { parca_id: a });
      await teklifVer(ureticiler[0], ilan, { parca_id: b });
      for (const parca_id of [null, a]) {
        const { error } = await ureticiler[0].istemci
          .from("teklifler")
          .insert(satir(ilan, ureticiler[0].id, { parca_id }));
        expect(error?.code).toBe("23505");
      }
    });

    it("başka ilanın parçası için teklif verilemez", async () => {
      const [ilan, digeri] = [await ilanAc(alici.id), await ilanAc(alici.id)];
      const { error } = await ureticiler[0].istemci
        .from("teklifler")
        .insert(satir(ilan, ureticiler[0].id, { parca_id: await parcaEkle(digeri, "Yabancı parça", 5) }));
      expect(error?.code).toBe("23503");
    });

    it("sınır dışı değerler veritabanında da reddedilir", async () => {
      const ilan = await ilanAc(alici.id);
      const denemeler: [Partial<YeniTeklif>, string][] = [
        [{ birim_fiyat_kurus: 0 }, "teklifler_sinirlar"],
        [{ birim_fiyat_kurus: 100_000_001 }, "teklifler_sinirlar"],
        [{ sure_gun: 731 }, "teklifler_sinirlar"],
        [{ kalip_maliyeti_kurus: 1_000_000_001 }, "teklifler_sinirlar"],
        [{ numune: true, numune_ucreti_kurus: -1 }, "teklifler_sinirlar"],
        [{ numune: false, numune_ucreti_kurus: 100 }, "teklifler_numune_ucreti_tutarli"],
        [{ gecerlilik_tarihi: gunEkle(bugun, -1) }, "teklifler_gecerlilik_aralik"],
        [{ gecerlilik_tarihi: gunEkle(bugun, 181) }, "teklifler_gecerlilik_aralik"],
      ];
      for (const [ek, kisit] of denemeler) {
        const { error } = await ureticiler[0].istemci
          .from("teklifler")
          .insert(satir(ilan, ureticiler[0].id, ek));
        expect(error?.message).toContain(`"${kisit}"`);
        expect(kisitIletisi(error!.message)).toBeTruthy();
      }
    });

    it("karar sütunları istemciden yazılamaz", async () => {
      const ilan = await ilanAc(alici.id);
      const ekle = await ureticiler[0].istemci
        .from("teklifler")
        .insert(satir(ilan, ureticiler[0].id, { durum: "kabul" }));
      expect(ekle.error?.code).toBe("42501");
      const teklif = await teklifVer(ureticiler[0], ilan);
      for (const degisim of [{ ret_nedeni: "x" }, { parca_id: null }, { guncellenme: bugun }]) {
        const { error } = await ureticiler[0].istemci
          .from("teklifler")
          .update(degisim)
          .eq("id", teklif.id);
        expect(error?.code).toBe("42501");
      }
    });
  });

  describe("gizlilik", () => {
    it("rakip teklifi hiçbir yoldan görünmez; talep sahibi hepsini tek sorguda görür", async () => {
      const ilan = await ilanAc(alici.id);
      const teklifler = [];
      for (const uretici of ureticiler) teklifler.push(await teklifVer(uretici, ilan));
      const [rakip] = teklifler;
      const { istemci, id } = ureticiler[1];

      const dogrudan = await istemci.from("teklifler").select("id").eq("gonderi_id", ilan);
      expect(dogrudan.data).toEqual([{ id: teklifler[1].id }]);
      const sayi = await istemci
        .from("teklifler")
        .select("id", { count: "exact", head: true })
        .eq("gonderi_id", ilan);
      expect(sayi.count).toBe(1);
      const ilandan = await karsilastirma(istemci, ilan);
      expect(ilandan?.teklifler.map((teklif) => teklif.id)).toEqual([teklifler[1].id]);
      const liste = await verilenTeklifler(istemci, { verenId: ureticiler[0].id, imlec: null });
      expect(liste.teklifler).toEqual([]);
      for (const degisim of [{ birim_fiyat_kurus: 1 }, { durum: "geri_cekildi" as const }]) {
        const { data } = await istemci.from("teklifler").update(degisim).eq("id", rakip.id).select("id");
        expect(data).toEqual([]);
      }
      const kabul = await kabulEt(ureticiler[1], rakip);
      expect(kabul.error?.code).toBe("42501");
      expect((await verilenTeklifler(istemci, { verenId: id, imlec: null })).teklifler.length).toBeGreaterThan(0);

      const sahip = await karsilastirma(alici.istemci, ilan);
      expect(sahip?.teklifler).toHaveLength(3);
      expect(sahip?.teklifler.map(({ firma }) => firma?.ad).sort()).toEqual([
        "Üretici 1 A.Ş.",
        "Üretici 2 A.Ş.",
        "Üretici 3 A.Ş.",
      ]);
      expect((await karsilastirma(baskaAlici.istemci, ilan))?.teklifler).toEqual([]);
    });

    it("teklif veren kapanan ilanı okur; başkası ve kaldırılan ilanda kendisi okuyamaz", async () => {
      const ilan = await ilanAc(alici.id);
      await teklifVer(ureticiler[0], ilan);
      const oku = async (hesap: Hesap) =>
        (await hesap.istemci.from("gonderiler").select("id").eq("id", ilan)).data?.length;
      await admin.from("gonderiler").update({ durum: "kapandi" }).eq("id", ilan);
      expect(await oku(ureticiler[0])).toBe(1);
      expect(await oku(ureticiler[1])).toBe(0);
      await admin.from("gonderiler").update({ durum: "kaldirildi" }).eq("id", ilan);
      expect(await oku(ureticiler[0])).toBe(0);
    });
  });

  describe("kabul", () => {
    it("üç tekliften biri kabul edilir: tek anlaşma, diğerleri ret, ilan kapanır, kayıt yazılır", async () => {
      const ilan = await ilanAc(alici.id);
      const parca = await parcaEkle(ilan, "Gövde", 500);
      const ilk = await teklifVer(ureticiler[0], ilan);
      const secilen = await teklifVer(ureticiler[1], ilan, {
        numune: true,
        numune_ucreti_kurus: 2500,
        kalip_maliyeti_kurus: 150000,
      });
      const parcali = await teklifVer(ureticiler[2], ilan, { parca_id: parca });

      const { data: anlasmaId, error } = await kabulEt(alici, secilen);
      expect(error).toBeNull();
      expect(await durumlar(ilk.id, secilen.id, parcali.id)).toEqual(["ret", "kabul", "ret"]);
      expect(await anlasmaSayisi(ilan)).toBe(1);

      const { data: anlasma } = await alici.istemci
        .from("anlasmalar")
        .select("*, anlasma_olaylari(yeni_durum, yapan_id)")
        .eq("id", anlasmaId!)
        .single();
      expect(anlasma).toMatchObject({
        teklif_id: secilen.id,
        alici_id: alici.id,
        saglayici_id: ureticiler[1].id,
        adet: 500,
        birim_fiyat_kurus: 10000,
        kalip_maliyeti_kurus: 150000,
        numune: true,
        numune_ucreti_kurus: 2500,
        kapora_orani: 50,
        durum: "anlasildi",
        anlasma_olaylari: [{ yeni_durum: "anlasildi", yapan_id: alici.id }],
      });
      const { data: gonderi } = await admin.from("gonderiler").select("durum").eq("id", ilan).single();
      expect(gonderi?.durum).toBe("kapandi");
      const { data: kayit } = await admin
        .from("islem_kaydi")
        .select("yapan_id, eylem, ayrinti")
        .eq("hedef_id", secilen.id);
      expect(kayit).toEqual([
        {
          yapan_id: alici.id,
          eylem: "teklif_kabul",
          ayrinti: { gonderi_id: ilan, anlasma_id: anlasmaId, kapanan_teklif: 2 },
        },
      ]);

      // Rakip, kazanan teklifi ve anlaşmayı göremez.
      const rakip = await ureticiler[0].istemci.from("anlasmalar").select("id").eq("gonderi_id", ilan);
      expect(rakip.data).toEqual([]);
      // Anlaşması tamamlanan ilan yeniden açılamaz.
      const ac = await alici.istemci.from("gonderiler").update({ durum: "yayinda" }).eq("id", ilan);
      expect(kisitIletisi(ac.error!.message)).toBe("Bu talep için anlaşma yapıldı; ilan yeniden açılamaz.");
    });

    it("parça teklifi kabul edilince yalnızca aynı parçanın teklifleri kapanır", async () => {
      const ilan = await ilanAc(alici.id);
      const [a, b] = [await parcaEkle(ilan, "Gövde", 400), await parcaEkle(ilan, "Kapak", 900)];
      const tamami = await teklifVer(ureticiler[0], ilan);
      const secilen = await teklifVer(ureticiler[0], ilan, { parca_id: a });
      const ayniParca = await teklifVer(ureticiler[1], ilan, { parca_id: a });
      const digerParca = await teklifVer(ureticiler[1], ilan, { parca_id: b });

      const { data: anlasmaId, error } = await kabulEt(alici, secilen);
      expect(error).toBeNull();
      expect(await durumlar(tamami.id, secilen.id, ayniParca.id, digerParca.id)).toEqual([
        "beklemede",
        "kabul",
        "ret",
        "beklemede",
      ]);
      const { data } = await admin.from("anlasmalar").select("adet").eq("id", anlasmaId!).single();
      expect(data?.adet).toBe(400);

      // Parçası anlaşılmış talebin tamamı kabul edilemez, o parçaya yeni teklif verilemez.
      expect((await kabulEt(alici, tamami)).error?.code).toBe("TK004");
      const yeni = await ureticiler[2].istemci
        .from("teklifler")
        .insert(satir(ilan, ureticiler[2].id, { parca_id: a }));
      expect(yeni.error?.message).toContain("teklifler_kapsam_acik");
      const kapali = await ureticiler[2].istemci.rpc("anlasilan_kapsamlar", { p_gonderi_id: ilan });
      expect(kapali.data).toEqual([a]);

      // Son parça da kabul edilince ilan kapanır.
      expect((await kabulEt(alici, digerParca)).error).toBeNull();
      const { data: gonderi } = await admin.from("gonderiler").select("durum").eq("id", ilan).single();
      expect(gonderi?.durum).toBe("kapandi");
      expect(await anlasmaSayisi(ilan)).toBe(2);
    });

    it("aynı anda gelen kabullerden yalnızca biri başarılı olur", async () => {
      for (let tur = 0; tur < 5; tur += 1) {
        const ilan = await ilanAc(alici.id);
        const teklifler = [];
        for (const uretici of ureticiler) teklifler.push(await teklifVer(uretici, ilan));
        // Üç farklı teklif ve aynı teklife ikinci istek birlikte gönderilir.
        const sonuclar = await Promise.all([...teklifler, teklifler[0]].map((t) => kabulEt(alici, t)));
        expect(sonuclar.filter(({ error }) => error === null)).toHaveLength(1);
        for (const { error } of sonuclar) if (error) expect(error.code).toBe("TK001");
        expect(await anlasmaSayisi(ilan)).toBe(1);
        expect((await durumlar(...teklifler.map(({ id }) => id))).sort()).toEqual(["kabul", "ret", "ret"]);
      }
    });

    it("kabul ile aynı anda gelen teklif kapanan ilanda bekleyen kalmaz", async () => {
      for (let tur = 0; tur < 5; tur += 1) {
        const ilan = await ilanAc(alici.id);
        const teklif = await teklifVer(ureticiler[0], ilan);
        const [kabul] = await Promise.all([
          kabulEt(alici, teklif),
          ureticiler[1].istemci.from("teklifler").insert(satir(ilan, ureticiler[1].id)),
          ureticiler[2].istemci.from("teklifler").insert(satir(ilan, ureticiler[2].id)),
        ]);
        expect(kabul.error).toBeNull();
        const { data } = await admin
          .from("teklifler")
          .select("id")
          .eq("gonderi_id", ilan)
          .eq("durum", "beklemede");
        expect(data).toEqual([]);
      }
    });

    it("geri çekilen, reddedilen ve süresi dolan teklif kabul edilemez", async () => {
      const ilan = await ilanAc(alici.id);
      const cekilen = await teklifVer(ureticiler[0], ilan);
      await ureticiler[0].istemci.from("teklifler").update({ durum: "geri_cekildi" }).eq("id", cekilen.id);
      expect((await kabulEt(alici, cekilen)).error?.code).toBe("TK001");

      const reddedilen = await teklifVer(ureticiler[1], ilan);
      await alici.istemci.rpc("teklif_reddet", { p_teklif_id: reddedilen.id });
      expect((await kabulEt(alici, reddedilen)).error?.code).toBe("TK001");

      // Tarih kuralı geçmiş günü yazdırmaz; süresi geçmiş satır karar verilmiş gibi eklenip açılır.
      const { data: dolan, error } = await admin
        .from("teklifler")
        .insert(satir(ilan, ureticiler[2].id, { durum: "ret", gecerlilik_tarihi: gunEkle(bugun, -1) }))
        .select("id")
        .single();
      expect(error).toBeNull();
      const { data: acilan } = await admin
        .from("teklifler")
        .update({ durum: "beklemede" })
        .eq("id", dolan!.id)
        .select("id, guncellenme")
        .single();
      expect((await kabulEt(alici, acilan!)).error?.code).toBe("TK002");
      expect(await anlasmaSayisi(ilan)).toBe(0);
    });

    it("alıcı ekrandayken fiyat değiştiyse kabul edilmez", async () => {
      const ilan = await ilanAc(alici.id);
      const gorulen = await teklifVer(ureticiler[0], ilan);
      await ureticiler[0].istemci.from("teklifler").update({ birim_fiyat_kurus: 99999 }).eq("id", gorulen.id);
      expect((await kabulEt(alici, gorulen)).error?.code).toBe("TK003");
      expect(await durumlar(gorulen.id)).toEqual(["beklemede"]);
    });

    it("başka alıcı, teklif veren ve ziyaretçi karar veremez", async () => {
      const ilan = await ilanAc(alici.id);
      const teklif = await teklifVer(ureticiler[0], ilan);
      for (const hesap of [baskaAlici, ureticiler[0], toptanci]) {
        expect((await kabulEt(hesap, teklif)).error?.code).toBe("42501");
        const ret = await hesap.istemci.rpc("teklif_reddet", { p_teklif_id: teklif.id });
        expect(ret.error?.code).toBe("42501");
      }
      const anonim = await ziyaretci().rpc("teklif_kabul", {
        p_teklif_id: teklif.id,
        p_surum: teklif.guncellenme,
      });
      expect(anonim.error?.code).toBe("42501");
      expect(await durumlar(teklif.id)).toEqual(["beklemede"]);
    });
  });

  describe("ret", () => {
    it("neden teklif sahibine görünür, kayıt yazılır; karar verilen teklif değiştirilemez", async () => {
      const ilan = await ilanAc(alici.id);
      const teklif = await teklifVer(ureticiler[0], ilan);
      const { error } = await alici.istemci.rpc("teklif_reddet", {
        p_teklif_id: teklif.id,
        p_neden: "  Teslim süresi uzun.  ",
      });
      expect(error).toBeNull();
      const { data } = await ureticiler[0].istemci
        .from("teklifler")
        .select("durum, ret_nedeni")
        .eq("id", teklif.id)
        .single();
      expect(data).toEqual({ durum: "ret", ret_nedeni: "Teslim süresi uzun." });
      const { data: kayit } = await admin.from("islem_kaydi").select("eylem").eq("hedef_id", teklif.id);
      expect(kayit).toEqual([{ eylem: "teklif_ret" }]);
      const duzenle = await ureticiler[0].istemci
        .from("teklifler")
        .update({ birim_fiyat_kurus: 1 })
        .eq("id", teklif.id)
        .select("id");
      expect(duzenle.data).toEqual([]);
      const tekrar = await alici.istemci.rpc("teklif_reddet", { p_teklif_id: teklif.id });
      expect(tekrar.error?.code).toBe("TK001");
    });
  });

  describe("teklif almış ilanın korunması", () => {
    it("teklif varken adet değişmez, teklifli parça silinmez; teklif çekilince adet değişir", async () => {
      const ilan = await ilanAc(alici.id);
      const parca = await parcaEkle(ilan, "Gövde", 500);
      const tamami = await teklifVer(ureticiler[0], ilan);
      await teklifVer(ureticiler[1], ilan, { parca_id: parca });
      const { istemci } = alici;

      const adet = () => istemci.from("gonderiler").update({ adet: 900 }).eq("id", ilan);
      expect((await adet()).error?.message).toContain("gonderiler_teklifli_adet");
      const parcaAdedi = await istemci.from("gonderi_parcalari").update({ adet: 9 }).eq("id", parca);
      expect(parcaAdedi.error?.message).toContain("gonderi_parcalari_teklifli_adet");
      const sil = await istemci.from("gonderi_parcalari").delete().eq("id", parca);
      expect(kisitIletisi(sil.error!.message)).toBe("Teklif verilmiş parça listeden çıkarılamaz.");
      const baslik = await istemci.from("gonderiler").update({ baslik: "Yeni başlık" }).eq("id", ilan);
      expect(baslik.error).toBeNull();

      await ureticiler[0].istemci.from("teklifler").update({ durum: "geri_cekildi" }).eq("id", tamami.id);
      expect((await adet()).error).toBeNull();
      // Anlaşması olmayan ilan teklifleri ve parçalarıyla birlikte silinebilir.
      const ilanSil = await istemci.from("gonderiler").delete().eq("id", ilan).select("id");
      expect(ilanSil.data).toHaveLength(1);
    });
  });

  it("iç işlevler istemciye kapalıdır", async () => {
    const ilan = await ilanAc(alici.id);
    const tamam = await alici.istemci.rpc("ilan_anlasmasi_tamam", { p_gonderi_id: ilan });
    expect(tamam.error?.code).toBe("42501");
    const acik = await alici.istemci.rpc("teklif_kapsami_acik", { p_gonderi_id: ilan, p_parca_id: ilan });
    expect(acik.error?.code).toBe("42501");
  });
});
