import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { AKIS_SAYFA_BOYU, akisSayfasi } from "@/lib/gonderi/akis";
import {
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

const admin = sunucu();
const DEPO = "gonderi-gorselleri";
const yolUret = (kullaniciId: string) => `${kullaniciId}/${randomUUID()}.jpg`;

/** Akışı uygulamanın sorgusuyla baştan sona gezer; görülen kimlikleri sırayla döndürür. */
async function akisiGez(istemci: Istemci, sahipId?: string): Promise<string[]> {
  const gorulen: string[] = [];
  let imlec: string | null = null;
  do {
    const sayfa = await akisSayfasi(istemci, { imlec: imlecOku(imlec), sahipId });
    expect(sayfa.gonderiler.length).toBeLessThanOrEqual(AKIS_SAYFA_BOYU);
    gorulen.push(...sayfa.gonderiler.map(({ id }) => id));
    imlec = sayfa.sonraki;
  } while (imlec);
  return gorulen;
}

let alici: Hesap;
let baskaAlici: Hesap;
let dogrulanmis: Hesap;
let dogrulanmamis: Hesap;
let kategoriId: string;

beforeAll(async () => {
  alici = await hesapAc("alici");
  baskaAlici = await hesapAc("alici");
  dogrulanmis = await hesapAc("uretici");
  dogrulanmamis = await hesapAc("uretici");
  await firmaAc(dogrulanmis.id, true);
  await firmaAc(dogrulanmamis.id, false);
  const { data, error } = await admin.from("kategoriler").select("id").limit(1).single();
  if (error) throw error;
  kategoriId = data.id;
});

afterAll(hesaplariSil);

const alanlar = () => ({
  p_baslik: "Akış testi için iş tulumu",
  p_aciklama: "Pamuklu, logolu, beş beden.",
  p_kategori_id: kategoriId,
  p_adet: 500,
  p_sehir: "Bursa",
  p_gorunurluk: "herkes" as const,
});
const ilan = (ek: Record<string, unknown> = {}) => ({
  ...alanlar(),
  p_tur: "uretim_talebi" as const,
  ...ek,
});
const duzenleme = (id: string, ek: Record<string, unknown> = {}) => ({
  ...alanlar(),
  p_id: id,
  ...ek,
});

async function ac(hesap: Hesap, ek: Record<string, unknown> = {}): Promise<string> {
  const { data, error } = await hesap.istemci.rpc("gonderi_ac", ilan(ek));
  if (error) throw new Error(error.message);
  return data;
}

describe("akış: görünürlük ve sayfalama", () => {
  it("1000 ilanda her ilan bir kez gelir; kısıtlı ilanı yalnızca yetkili görür", async () => {
    const sahip = await hesapAc("alici");
    // Aynı anda açılmış ilanlar da var: 1000 ilan yalnızca 40 farklı zaman taşır.
    const satirlar = Array.from({ length: 1000 }, (_, i) => ({
      sahip_id: sahip.id,
      tur: (["uretim_talebi", "toptan_alim", "stok_ilani"] as const)[i % 3],
      baslik: `Sayfalama denemesi ${i}`,
      adet: i + 1,
      sehir: "Bursa",
      gorunurluk: i % 4 === 0 ? ("dogrulanmis" as const) : ("herkes" as const),
      olusturulma: new Date(Date.UTC(2026, 0, 1, 0, i % 40)).toISOString(),
    }));
    const { data, error } = await admin.from("gonderiler").insert(satirlar).select("id, gorunurluk");
    expect(error).toBeNull();
    const hepsi = data!.map(({ id }) => id).sort();
    const acik = data!.filter((s) => s.gorunurluk === "herkes").map(({ id }) => id).sort();
    expect(hepsi).toHaveLength(1000);
    expect(acik).toHaveLength(750);

    const bizim = new Set(hepsi);
    const beklenen = [
      ["oturumsuz", ziyaretci(), acik],
      ["doğrulanmamış", dogrulanmamis.istemci, acik],
      ["doğrulanmış", dogrulanmis.istemci, hepsi],
      ["ilan sahibi", sahip.istemci, hepsi],
    ] as const;
    for (const [kim, istemci, gormeli] of beklenen) {
      const gorulen = await akisiGez(istemci);
      expect(new Set(gorulen).size, `${kim}: yinelenen ilan`).toBe(gorulen.length);
      expect(gorulen.filter((id) => bizim.has(id)).sort(), kim).toEqual(gormeli);
    }
    expect((await akisiGez(sahip.istemci, sahip.id)).sort()).toEqual(hepsi);
  });

  it("sayfalar arasında yeni ilan açılınca ilk sayfadaki ilan yinelenmez", async () => {
    const ilk = await akisSayfasi(ziyaretci(), { imlec: null });
    await ilanAc(alici.id, { baslik: "Araya giren yeni ilan" });
    const ikinci = await akisSayfasi(ziyaretci(), { imlec: imlecOku(ilk.sonraki) });
    const ilkKimlikler = ilk.gonderiler.map(({ id }) => id);
    expect(ikinci.gonderiler.length).toBeGreaterThan(0);
    expect(ikinci.gonderiler.some(({ id }) => ilkKimlikler.includes(id))).toBe(false);
  });

  it("üç türde ilan açılır ve firma, kategori ve kapakla akışta görünür", async () => {
    const hesap = await hesapAc("alici");
    await rolVer(hesap.id, "toptanci");
    await firmaAc(hesap.id, true, "Üç Tür Ltd. Şti.");
    const kapak = yolUret(hesap.id);
    await ac(hesap, { p_tur: "uretim_talebi" });
    await ac(hesap, { p_tur: "toptan_alim" });
    await ac(hesap, { p_tur: "stok_ilani", p_gorseller: [kapak, yolUret(hesap.id)] });

    const { gonderiler } = await akisSayfasi(ziyaretci(), { imlec: null });
    const bizim = gonderiler.filter(({ firma }) => firma?.ad === "Üç Tür Ltd. Şti.");
    expect(bizim.map(({ tur }) => tur)).toEqual(["stok_ilani", "toptan_alim", "uretim_talebi"]);
    expect(bizim.every(({ firma, kategori }) => firma?.dogrulandi && kategori?.ad)).toBe(true);
    expect(bizim[0].gorseller).toEqual([{ yol: kapak }]);
  });

  it("kapalı ilan akıştan ve doğrudan okumadan düşer, sahibinin listesinde kalır", async () => {
    const id = await ac(alici);
    const durumYaz = (durum: "kapandi" | "yayinda") =>
      alici.istemci.from("gonderiler").update({ durum }).eq("id", id).select("id");

    expect((await durumYaz("kapandi")).data).toHaveLength(1);
    expect(await akisiGez(alici.istemci)).not.toContain(id);
    expect(await akisiGez(alici.istemci, alici.id)).toContain(id);
    // Başkası sahip kimliğini kendisi verse de kapalı ilanı göremez.
    expect(await akisiGez(baskaAlici.istemci, alici.id)).not.toContain(id);
    const dogrudan = await dogrulanmis.istemci.from("gonderiler").select("id").eq("id", id);
    expect(dogrudan.data).toEqual([]);

    expect((await durumYaz("yayinda")).data).toHaveLength(1);
    expect(await akisiGez(ziyaretci())).toContain(id);
  });
});

describe("ilan açma ve düzenleme işlevleri", () => {
  it("rolü uymayan ve oturumsuz kişi ilan açamaz", async () => {
    const uretici = await dogrulanmis.istemci.rpc("gonderi_ac", ilan());
    expect(uretici.error?.code).toBe("42501");
    const stok = await alici.istemci.rpc("gonderi_ac", ilan({ p_tur: "stok_ilani" }));
    expect(stok.error?.code).toBe("42501");
    const anonim = await ziyaretci().rpc("gonderi_ac", ilan());
    expect(anonim.error?.code).toBe("42501");
  });

  it("hatalı parça bütün kaydı geri alır", async () => {
    const baslik = `Geri alınacak ${randomUUID()}`;
    const { error } = await alici.istemci.rpc(
      "gonderi_ac",
      ilan({ p_baslik: baslik, p_parcalar: [{ ad: "Gövde", adet: 0 }] }),
    );
    expect(error?.code).toBe("23514");
    const { data } = await admin.from("gonderiler").select("id").eq("baslik", baslik);
    expect(data).toEqual([]);
  });

  it("başkası, elle gönderilen istekle de düzenleyemez", async () => {
    const id = await ac(alici, { p_parcalar: [{ ad: "Gövde", adet: 5 }] });
    for (const kisi of [baskaAlici, dogrulanmis]) {
      const { error } = await kisi.istemci.rpc(
        "gonderi_duzenle",
        duzenleme(id, { p_baslik: "Ele geçirildi" }),
      );
      expect(error?.code).toBe("42501");
      const durum = await kisi.istemci
        .from("gonderiler")
        .update({ durum: "kapandi" })
        .eq("id", id)
        .select("id");
      expect(durum.data).toEqual([]);
    }
    const anonim = await ziyaretci().rpc("gonderi_duzenle", duzenleme(id));
    expect(anonim.error?.code).toBe("42501");
    const { data } = await admin
      .from("gonderiler")
      .select("baslik, durum, gonderi_parcalari(ad)")
      .eq("id", id)
      .single();
    expect(data).toEqual({
      baslik: "Akış testi için iş tulumu",
      durum: "yayinda",
      gonderi_parcalari: [{ ad: "Gövde" }],
    });
  });

  it("düzenlemede kalan parçanın kimliği korunur, başkasının parçasına dokunulmaz", async () => {
    const yabanci = await ac(baskaAlici, { p_parcalar: [{ ad: "Yabancı parça", adet: 1 }] });
    const id = await ac(alici, {
      p_parcalar: [
        { ad: "Gövde", adet: 5 },
        { ad: "Kapak", adet: 6 },
      ],
    });
    const parcalar = async (gonderiId: string) => {
      const { data } = await admin
        .from("gonderi_parcalari")
        .select("id, ad, adet")
        .eq("gonderi_id", gonderiId)
        .order("sira");
      return data!;
    };
    const [govde] = await parcalar(id);
    const [yabanciParca] = await parcalar(yabanci);

    const { error } = await alici.istemci.rpc(
      "gonderi_duzenle",
      duzenleme(id, {
        p_parcalar: [
          { ad: "Yeni parça", adet: 1 },
          { id: govde.id, ad: "Gövde (metal)", adet: 9 },
          { id: yabanciParca.id, ad: "Ele geçirme", adet: 2 },
        ],
      }),
    );
    expect(error).toBeNull();
    const sonra = await parcalar(id);
    expect(sonra.map(({ ad }) => ad)).toEqual(["Yeni parça", "Gövde (metal)", "Ele geçirme"]);
    expect(sonra[1]).toEqual({ id: govde.id, ad: "Gövde (metal)", adet: 9 });
    expect(await parcalar(yabanci)).toEqual([yabanciParca]);
  });

  it("yöneticinin kaldırdığı ilanı sahibi yeniden yayınlayamaz ve düzenleyemez", async () => {
    const id = await ilanAc(alici.id, { durum: "kaldirildi" });
    const yayin = await alici.istemci
      .from("gonderiler")
      .update({ durum: "yayinda" })
      .eq("id", id)
      .select("id");
    expect(yayin.data).toEqual([]);
    const duzenle = await alici.istemci.rpc("gonderi_duzenle", duzenleme(id));
    expect(duzenle.error?.code).toBe("42501");
  });

  it("API'ye doğrudan yazan kullanıcı da saatte 20 ilanı aşamaz", async () => {
    const hesap = await hesapAc("alici");
    const sonuclar = await Promise.all(
      Array.from({ length: 24 }, () => hesap.istemci.rpc("gonderi_ac", ilan())),
    );
    expect(sonuclar.filter(({ error }) => error === null)).toHaveLength(20);
    for (const { error, status } of sonuclar.filter((sonuc) => sonuc.error)) {
      expect(error?.code).toBe("PT429");
      expect(status).toBe(429);
    }
  });
});

describe("ilan görselleri", () => {
  it("görsel satırı ilanın görünürlüğünü izler", async () => {
    const id = await ac(alici, { p_gorunurluk: "dogrulanmis", p_gorseller: [yolUret(alici.id)] });
    const oku = async (istemci: Istemci) =>
      (await istemci.from("gonderi_gorselleri").select("id").eq("gonderi_id", id)).data;
    expect(await oku(ziyaretci())).toEqual([]);
    expect(await oku(dogrulanmamis.istemci)).toEqual([]);
    expect(await oku(dogrulanmis.istemci)).toHaveLength(1);
    expect(await oku(alici.istemci)).toHaveLength(1);
  });

  it("başkasının görsel yolu kendi ilanına yazılamaz", async () => {
    const { error } = await alici.istemci.rpc(
      "gonderi_ac",
      ilan({ p_gorseller: [yolUret(baskaAlici.id)] }),
    );
    expect(error?.code).toBe("42501");
  });

  it("en fazla 5 görsel eklenir; başkası ekleyemez ve silemez", async () => {
    const alti = await alici.istemci.rpc(
      "gonderi_ac",
      ilan({ p_gorseller: Array.from({ length: 6 }, () => yolUret(alici.id)) }),
    );
    expect(alti.error?.code).toBe("23514");

    const id = await ac(alici, { p_gorseller: [yolUret(alici.id)] });
    const ekle = await baskaAlici.istemci
      .from("gonderi_gorselleri")
      .insert({ gonderi_id: id, yol: yolUret(baskaAlici.id), sira: 1 });
    expect(ekle.error?.code).toBe("42501");
    const sil = await baskaAlici.istemci
      .from("gonderi_gorselleri")
      .delete()
      .eq("gonderi_id", id)
      .select("id");
    expect(sil.data).toEqual([]);
  });

  it("düzenlemede çıkarılan görselin yolu döner, kalanlar yeniden sıralanır", async () => {
    const [a, b, c, d] = Array.from({ length: 4 }, () => yolUret(alici.id));
    const id = await ac(alici, { p_gorseller: [a, b, c] });
    const oku = async () => {
      const { data } = await admin
        .from("gonderi_gorselleri")
        .select("id, yol, sira")
        .eq("gonderi_id", id)
        .order("sira");
      return data!;
    };
    const [, ikinci, ucuncu] = await oku();
    const { data, error } = await alici.istemci.rpc(
      "gonderi_duzenle",
      duzenleme(id, { p_kalan_gorseller: [ikinci.id, ucuncu.id], p_yeni_gorseller: [d] }),
    );
    expect(error).toBeNull();
    expect(data).toEqual([a]);
    expect((await oku()).map(({ yol, sira }) => [yol, sira])).toEqual([
      [b, 0],
      [c, 1],
      [d, 2],
    ]);
  });

  it("depo istemciye kapalıdır: yüklenemez, okunamaz, imzalanamaz", async () => {
    const yol = yolUret(alici.id);
    const jpg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]);
    const secenek = { contentType: "image/jpeg" };
    const sahibi = await alici.istemci.storage.from(DEPO).upload(yol, jpg, secenek);
    expect(sahibi.error).not.toBeNull();

    const yukle = await admin.storage.from(DEPO).upload(yol, jpg, secenek);
    expect(yukle.error).toBeNull();
    try {
      for (const istemci of [ziyaretci(), alici.istemci, dogrulanmamis.istemci]) {
        const depo = istemci.storage.from(DEPO);
        expect((await depo.download(yol)).error).not.toBeNull();
        expect((await depo.createSignedUrl(yol, 60)).error).not.toBeNull();
      }
      const acik = await fetch(admin.storage.from(DEPO).getPublicUrl(yol).data.publicUrl);
      expect(acik.ok).toBe(false);
      const imzali = await admin.storage.from(DEPO).createSignedUrl(yol, 60);
      expect((await fetch(imzali.data!.signedUrl)).status).toBe(200);
    } finally {
      await admin.storage.from(DEPO).remove([yol]);
    }
  });

  it("izinsiz tür ve 5 MB üstü dosya sunucu yolundan da yüklenemez", async () => {
    const depo = admin.storage.from(DEPO);
    const html = await depo.upload(yolUret(alici.id), new TextEncoder().encode("<b>"), {
      contentType: "text/html",
    });
    expect(html.error).not.toBeNull();
    const buyuk = await depo.upload(yolUret(alici.id), new Uint8Array(5 * 1024 * 1024 + 1), {
      contentType: "image/jpeg",
    });
    expect(buyuk.error).not.toBeNull();
  });
});
