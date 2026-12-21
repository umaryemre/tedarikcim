import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  GECISLER,
  siradakiTaraf,
  yapilabilirler,
  eylemDurumu,
  type AnlasmaDurumu,
  type Taraf,
} from "@/lib/anlasma/kurallar";
import {
  ANLASMA_SAYFA_BOYU,
  anlasmaAyrintisi,
  anlasmaListesi,
  listeImleciOku,
} from "@/lib/anlasma/liste";
import { gunYaz } from "@/lib/bicim";
import { ANLASMA_DURUMU_ETIKETI, kisitIletisi } from "@/lib/etiketler";
import type { Database } from "@/lib/supabase/veritabani";
import { gunEkle } from "@/lib/teklif/kurallar";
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
const DURUMLAR = Object.keys(ANLASMA_DURUMU_ETIKETI) as AnlasmaDurumu[];
const GEREKCE = "Test için yeterince uzun bir gerekçe.";
const PDF = new TextEncoder().encode("%PDF-1.4\n%örnek\n");

type YeniAnlasma = Database["public"]["Tables"]["anlasmalar"]["Insert"];

describe("sipariş", () => {
  let alici: Hesap;
  let saglayici: Hesap;
  let disari: Hesap;
  let yonetici: Hesap;
  const dekontlar: string[] = [];

  beforeAll(async () => {
    alici = await hesapAc("alici", { ad_soyad: "Ayşe Alıcı" });
    saglayici = await hesapAc("uretici");
    disari = await hesapAc("uretici");
    yonetici = await hesapAc("alici");
    await rolVer(yonetici.id, "yonetici");
    await firmaAc(saglayici.id, true, "Sipariş Test Üretim A.Ş.");
  });

  afterAll(async () => {
    if (dekontlar.length > 0) await admin.storage.from("dekontlar").remove(dekontlar);
    await hesaplariSil();
  });

  /** Doğrudan sunucu yoluyla anlaşma açar; teklif_kabul ayrıca denenir. */
  async function anlasmaAc(ek: Partial<YeniAnlasma> = {}): Promise<string> {
    const gonderi_id = await ilanAc(alici.id);
    const { data: teklif } = await admin
      .from("teklifler")
      .insert({
        gonderi_id,
        veren_id: saglayici.id,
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
        alici_id: alici.id,
        saglayici_id: saglayici.id,
        adet: 500,
        birim_fiyat_kurus: 12500,
        kapora_orani: 30,
        ...ek,
      })
      .select("id")
      .single()
      .throwOnError();
    return data.id;
  }

  const oku = async (id: string) => {
    const { data } = await admin
      .from("anlasmalar")
      .select("durum, guncellenme, sira_kimde")
      .eq("id", id)
      .single()
      .throwOnError();
    return data;
  };
  const olaylar = async (id: string) => {
    const { data } = await admin
      .from("anlasma_olaylari")
      .select("onceki_durum, yeni_durum, yapan_id, aciklama")
      .eq("anlasma_id", id)
      .order("olusturulma")
      .throwOnError();
    return data;
  };

  /** Verilen hesabın oturumuyla geçiş ister; sürüm verilmezse güncel sürüm kullanılır. */
  async function ilerlet(
    hesap: Hesap,
    id: string,
    yeni: AnlasmaDurumu,
    { surum, aciklama = GEREKCE }: { surum?: string; aciklama?: string } = {},
  ) {
    const p_surum = surum ?? (await oku(id)).guncellenme;
    return yeni === "kapora_gonderildi"
      ? hesap.istemci.rpc("kapora_gonder", {
          p_anlasma_id: id,
          p_surum,
          p_gonderim_tarihi: bugun,
        })
      : hesap.istemci.rpc("anlasma_ilerlet", {
          p_anlasma_id: id,
          p_yeni: yeni,
          p_surum,
          p_aciklama: aciklama,
        });
  }

  async function yurut(id: string, ...adimlar: [Hesap, AnlasmaDurumu][]) {
    for (const [hesap, yeni] of adimlar) {
      const { error } = await ilerlet(hesap, id, yeni);
      expect(error, yeni).toBeNull();
    }
  }

  describe("geçiş kuralı", () => {
    it("ekrandaki tablo ile veritabanındaki tablo aynıdır", async () => {
      const { data, error } = await admin.rpc("anlasma_gecisleri");
      expect(error).toBeNull();
      const satir = (g: {
        onceki: string;
        yeni: string;
        taraf: string;
        numune?: boolean | null;
        kapora?: boolean | null;
        gerekce?: boolean;
      }) =>
        [g.onceki, g.yeni, g.taraf, g.numune ?? "-", g.kapora ?? "-", g.gerekce ?? false].join("|");
      expect(data!.map(satir).toSorted()).toEqual(GECISLER.map(satir).toSorted());
    });

    // Bütün durum × hedef × taraf birleşimleri gerçek işlevle, tarafın oturumuyla denenir.
    it.each([
      { numune: true, kapora: false },
      { numune: true, kapora: true },
      { numune: false, kapora: false },
      { numune: false, kapora: true },
    ])("izinli geçişler geçer, izinsizler geçmez: %o", { timeout: 60_000 }, async ({ numune, kapora }) => {
      const id = await anlasmaAc({ numune });
      if (kapora) await yurut(id, [alici, "kapora_gonderildi"]);
      for (const durum of DURUMLAR) {
        for (const taraf of ["alici", "saglayici"] as const satisfies Taraf[]) {
          const izinli = yapilabilirler({ durum, numune, kaporaBildirildi: kapora }, taraf).map(eylemDurumu);
          for (const yeni of DURUMLAR) {
            // Kaporasız turda kapora bildirmek turun koşulunu bozar; diğer turda denenir.
            if (yeni === "kapora_gonderildi" && !kapora && izinli.includes(yeni)) continue;
            const { data: once } = await admin
              .from("anlasmalar")
              .update({ durum })
              .eq("id", id)
              .select("guncellenme, sira_kimde")
              .single()
              .throwOnError();
            const beklenenSira = siradakiTaraf({ durum, numune });
            expect(once.sira_kimde).toBe(
              beklenenSira && (beklenenSira === "alici" ? alici.id : saglayici.id),
            );
            const { error } = await ilerlet(taraf === "alici" ? alici : saglayici, id, yeni, {
              surum: once.guncellenme,
            });
            const ad = `${durum} → ${yeni} (${taraf})`;
            if (izinli.includes(yeni)) {
              expect(error, ad).toBeNull();
              expect((await oku(id)).durum, ad).toBe(yeni);
            } else {
              expect(["42501", "AN002"], ad).toContain(error?.code);
              expect((await oku(id)).durum, ad).toBe(durum);
            }
          }
        }
      }
    });
  });

  describe("baştan sona", () => {
    it("teklifin kabulünden tamamlanmaya, ulaşmayan kapora ve numune düzeltmesiyle", async () => {
      const ilan = await ilanAc(alici.id, { aciklama: "Pamuklu, 380 gram." });
      await admin.from("firmalar").update({ kapora_orani: 10 }).eq("sahip_id", saglayici.id);
      const { data: teklif } = await saglayici.istemci
        .from("teklifler")
        .insert({
          gonderi_id: ilan,
          veren_id: saglayici.id,
          birim_fiyat_kurus: 333,
          en_az_adet: 1,
          sure_gun: 10,
          numune: true,
          numune_ucreti_kurus: 55,
          kalip_maliyeti_kurus: 0,
        })
        .select("id, guncellenme")
        .single()
        .throwOnError();
      const { data: id } = await alici.istemci
        .rpc("teklif_kabul", { p_teklif_id: teklif.id, p_surum: teklif.guncellenme })
        .throwOnError();

      // Oran ve ilan metni sonradan değişir; anlaşma etkilenmez.
      await admin.from("firmalar").update({ kapora_orani: 50 }).eq("sahip_id", saglayici.id);
      await admin.from("gonderiler").update({ aciklama: "Değişti" }).eq("id", ilan);

      await yurut(
        id,
        [alici, "kapora_gonderildi"],
        [saglayici, "anlasildi"],
        [alici, "kapora_gonderildi"],
        [saglayici, "kapora_onaylandi"],
        [saglayici, "numune_gonderildi"],
        [alici, "kapora_onaylandi"],
        [saglayici, "numune_gonderildi"],
        [alici, "numune_onaylandi"],
        [saglayici, "uretimde"],
        [saglayici, "teslim_edildi"],
        [alici, "tamamlandi"],
      );

      const anlasma = (await anlasmaAyrintisi(saglayici.istemci, id))!;
      expect(anlasma).toMatchObject({
        durum: "tamamlandi",
        kapora_orani: 10,
        // (333 × 500 + 55) × %10 = 16655,5 → 16656
        kapora_tutari_kurus: 16656,
        talep_aciklamasi: "Pamuklu, 380 gram.",
        alici_ad: "Ayşe Alıcı",
        saglayici_ad: "Sipariş Test Üretim A.Ş.",
      });
      // En yeni üstte: her adım kim, ne zaman, hangi adım bilgisiyle bir kez yazılmıştır.
      expect(anlasma.olaylar.toReversed().map(({ yeni_durum, yapan_id }) => [yeni_durum, yapan_id])).toEqual([
        ["anlasildi", alici.id],
        ["kapora_gonderildi", alici.id],
        ["anlasildi", saglayici.id],
        ["kapora_gonderildi", alici.id],
        ["kapora_onaylandi", saglayici.id],
        ["numune_gonderildi", saglayici.id],
        ["kapora_onaylandi", alici.id],
        ["numune_gonderildi", saglayici.id],
        ["numune_onaylandi", alici.id],
        ["uretimde", saglayici.id],
        ["teslim_edildi", saglayici.id],
        ["tamamlandi", alici.id],
      ]);
      expect(
        anlasma.kaporalar.map(({ onaylandi, ulasmadi_zamani }) => [onaylandi, Boolean(ulasmadi_zamani)]),
      ).toEqual([
        [true, false],
        [false, true],
      ]);
      expect(anlasma.kaporalar[0].tutar_kurus).toBe(16656);
    });

    it("numunesiz anlaşmada kapora onayından üretime geçilir", async () => {
      const id = await anlasmaAc({ numune: false });
      await yurut(
        id,
        [alici, "kapora_gonderildi"],
        [saglayici, "kapora_onaylandi"],
        [saglayici, "uretimde"],
        [saglayici, "teslim_edildi"],
        [alici, "tamamlandi"],
      );
      expect(await olaylar(id)).toHaveLength(5);
    });
  });

  describe("yetki ve yineleme", () => {
    it("sırası gelmeyen taraf, ilgisiz kişi ve ziyaretçi durumu değiştiremez", async () => {
      const id = await anlasmaAc();
      const { guncellenme: surum } = await oku(id);
      for (const hesap of [saglayici, disari, yonetici]) {
        expect((await ilerlet(hesap, id, "kapora_gonderildi", { surum })).error?.code).toBe("42501");
      }
      expect((await ilerlet(disari, id, "iptal", { surum })).error?.code).toBe("42501");
      const anonim = await ziyaretci().rpc("anlasma_ilerlet", {
        p_anlasma_id: id,
        p_yeni: "iptal",
        p_surum: surum,
      });
      expect(anonim.error?.code).toBe("42501");
      expect((await oku(id)).durum).toBe("anlasildi");
      expect(await olaylar(id)).toEqual([]);
    });

    it("kapora gönderimi genel geçiş işleviyle yazılamaz; iç işlevler istemciye kapalıdır", async () => {
      const id = await anlasmaAc();
      const { guncellenme: p_surum } = await oku(id);
      const ortak = { p_anlasma_id: id, p_yeni: "kapora_gonderildi" as const, p_surum };
      expect((await alici.istemci.rpc("anlasma_ilerlet", ortak)).error?.code).toBe("AN002");
      const ic = await alici.istemci.rpc("anlasma_gecir", { ...ortak, p_aciklama: GEREKCE });
      expect(ic.error?.code).toBe("42501");
      expect((await alici.istemci.rpc("anlasma_gecisleri")).error?.code).toBe("42501");
    });

    it("aynı adıma aynı anda ya da art arda basılması tek olay yazar", async () => {
      const id = await anlasmaAc();
      for (let tur = 0; tur < 3; tur++) {
        const { guncellenme: surum } = await oku(id);
        const once = (await olaylar(id)).length;
        const [hesap, yeni] =
          tur % 2 === 0 ? ([alici, "kapora_gonderildi"] as const) : ([saglayici, "anlasildi"] as const);
        const sonuclar = await Promise.all(
          Array.from({ length: 4 }, () => ilerlet(hesap, id, yeni, { surum })),
        );
        expect(sonuclar.filter(({ error }) => !error)).toHaveLength(1);
        for (const { error } of sonuclar) if (error) expect(error.code).toBe("AN001");
        expect((await ilerlet(hesap, id, yeni, { surum })).error?.code).toBe("AN001");
        expect(await olaylar(id)).toHaveLength(once + 1);
      }
      const { count } = await admin
        .from("kapora_kayitlari")
        .select("id", { count: "exact", head: true })
        .eq("anlasma_id", id);
      expect(count).toBe(2);
    });

    it("durum başa dönse de eski sürümle gönderilen istek işlenmez", async () => {
      const id = await anlasmaAc();
      const { guncellenme: eski } = await oku(id);
      await yurut(id, [alici, "kapora_gonderildi"], [saglayici, "anlasildi"]);
      expect((await ilerlet(alici, id, "kapora_gonderildi", { surum: eski })).error?.code).toBe("AN001");
      expect((await oku(id)).durum).toBe("anlasildi");
    });

    it("gerekçe isteyen adım gerekçesiz geçmez", async () => {
      const id = await anlasmaAc();
      for (const aciklama of ["", "kısa", " \n ".repeat(10)]) {
        expect((await ilerlet(alici, id, "iptal", { aciklama })).error?.code).toBe("AN003");
      }
      const uzun = await ilerlet(alici, id, "iptal", { aciklama: "a".repeat(1001) });
      expect(kisitIletisi(uzun.error!.message)).toMatch(/1000 karakter/);
      expect((await oku(id)).durum).toBe("anlasildi");
    });
  });

  describe("iptal ve itiraz", () => {
    it("alıcı kapora bildirdikten sonra firma tek başına iptal edemez, alıcı eder", async () => {
      const id = await anlasmaAc();
      await yurut(id, [alici, "kapora_gonderildi"], [saglayici, "anlasildi"]);
      expect((await ilerlet(saglayici, id, "iptal")).error?.code).toBe("42501");
      await yurut(id, [alici, "iptal"]);
    });

    it("tabloya doğrudan eklenen kapora kaydı siparişi etkilemez ve ekranda görünmez", async () => {
      const id = await anlasmaAc();
      const { error } = await alici.istemci
        .from("kapora_kayitlari")
        .insert({ anlasma_id: id, gonderen_id: alici.id, tutar_kurus: 1 });
      expect(error).toBeNull();
      const bagla = await alici.istemci
        .from("kapora_kayitlari")
        .insert({ anlasma_id: id, gonderen_id: alici.id, tutar_kurus: 1, olay_id: randomUUID() });
      expect(bagla.error?.code).toBe("42501");
      expect((await anlasmaAyrintisi(saglayici.istemci, id))!.kaporalar).toEqual([]);
      await yurut(id, [saglayici, "iptal"]);
    });

    it("iptal edilen anlaşmanın kapsamı yeniden açılır", async () => {
      const id = await anlasmaAc();
      const { data } = await admin.from("anlasmalar").select("gonderi_id").eq("id", id).single();
      const kapsam = () =>
        alici.istemci.rpc("anlasilan_kapsamlar", { p_gonderi_id: data!.gonderi_id });
      expect((await kapsam()).data).toHaveLength(1);
      await yurut(id, [alici, "iptal"]);
      expect((await kapsam()).data).toEqual([]);
    });

    it("itiraz gerekçesiyle kaydedilir ve siparişi durdurur", async () => {
      const id = await anlasmaAc();
      await yurut(id, [alici, "kapora_gonderildi"], [saglayici, "itirazda"]);
      const { data } = await alici.istemci
        .from("itirazlar")
        .select("acan_id, gerekce, durum, olay_id")
        .eq("anlasma_id", id);
      expect(data).toEqual([
        { acan_id: saglayici.id, gerekce: GEREKCE, durum: "acik", olay_id: expect.any(String) },
      ]);
      expect((await oku(id)).sira_kimde).toBeNull();
      expect((await ilerlet(saglayici, id, "kapora_onaylandi")).error?.code).toBe("AN002");
    });
  });

  describe("kapora ve dekont", () => {
    const gonder = async (id: string, ek: { p_gonderim_tarihi?: string; p_dekont_yolu?: string }) =>
      alici.istemci.rpc("kapora_gonder", {
        p_anlasma_id: id,
        p_surum: (await oku(id)).guncellenme,
        p_gonderim_tarihi: bugun,
        ...ek,
      });

    it("tarih anlaşma günü ile bugün arasında olmalıdır", async () => {
      const id = await anlasmaAc();
      for (const p_gonderim_tarihi of [gunEkle(bugun, -1), gunEkle(bugun, 1)]) {
        const { error } = await gonder(id, { p_gonderim_tarihi });
        expect(kisitIletisi(error!.message)).toMatch(/anlaşma günü ile bugün/);
      }
      // Hata geçişi de geri alır.
      expect((await oku(id)).durum).toBe("anlasildi");
      expect(await olaylar(id)).toEqual([]);
    });

    it("dekont yolu yalnızca bu anlaşmanın klasöründe olabilir", async () => {
      const id = await anlasmaAc();
      const dosya = `${randomUUID()}.pdf`;
      for (const yol of [
        dosya,
        `${saglayici.id}/${id}/${dosya}`,
        `${alici.id}/${randomUUID()}/${dosya}`,
        `${alici.id}/${id}/../${dosya}`,
        `${alici.id}/${id}/belge.pdf`,
      ]) {
        expect((await gonder(id, { p_dekont_yolu: yol })).error?.code, yol).toBe("42501");
      }
    });

    it("dekontu taraflar açar; yönetici yalnızca itiraz varsa, ilgisiz kişi hiç açamaz", async () => {
      const id = await anlasmaAc();
      const yol = `${alici.id}/${id}/${randomUUID()}.pdf`;
      dekontlar.push(yol);
      const yukleme = await alici.istemci.storage
        .from("dekontlar")
        .upload(yol, PDF, { contentType: "application/pdf" });
      expect(yukleme.error).toBeNull();
      expect((await gonder(id, { p_dekont_yolu: yol })).error).toBeNull();

      const acilir = async (hesap: Hesap) => {
        const { data } = await hesap.istemci.storage.from("dekontlar").createSignedUrl(yol, 60);
        return Boolean(data?.signedUrl);
      };
      expect(await acilir(alici)).toBe(true);
      expect(await acilir(saglayici)).toBe(true);
      expect(await acilir(yonetici)).toBe(false);
      expect(await acilir(disari)).toBe(false);

      await yurut(id, [saglayici, "itirazda"]);
      expect(await acilir(yonetici)).toBe(true);
      expect(await acilir(disari)).toBe(false);
    });
  });

  describe("listeler", () => {
    it("bekleyenler önde gelir; sayfalar eksiksiz ve yinelemesizdir", async () => {
      const kisi = await hesapAc("alici");
      const eski = alici;
      alici = kisi;
      try {
        // Eskiden yeniye: ilk 12'si alıcıyı, kalan 12'si firmayı bekler.
        const bekleyen: string[] = [];
        const diger: string[] = [];
        for (let sira = 0; sira < 24; sira++) {
          const bende = sira < 12;
          const id = await anlasmaAc({ durum: bende ? "teslim_edildi" : sira === 23 ? "tamamlandi" : "uretimde" });
          (bende ? bekleyen : diger).unshift(id);
        }
        const secenek = { kullaniciId: kisi.id };
        const ilk = await anlasmaListesi(kisi.istemci, { ...secenek, konum: null });
        expect(ilk.anlasmalar).toHaveLength(ANLASMA_SAYFA_BOYU);
        const ikinci = await anlasmaListesi(kisi.istemci, {
          ...secenek,
          konum: listeImleciOku(ilk.sonraki),
        });
        expect(ikinci.sonraki).toBeNull();
        expect([...ilk.anlasmalar, ...ikinci.anlasmalar].map(({ id }) => id)).toEqual([
          ...bekleyen,
          ...diger,
        ]);
        // İlgisiz kişi, başkasının kimliğini verse de satır göremez.
        const baskasi = await anlasmaListesi(disari.istemci, { ...secenek, konum: null });
        expect(baskasi.anlasmalar).toEqual([]);
      } finally {
        alici = eski;
      }
    });

    it("ayrıntı ilgisiz kişiye boş döner", async () => {
      const id = await anlasmaAc();
      expect(await anlasmaAyrintisi(disari.istemci, id)).toBeNull();
      expect((await anlasmaAyrintisi(alici.istemci, id))?.id).toBe(id);
    });
  });
});
