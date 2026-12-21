import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { vergiNoGecerli } from "@/lib/dogrulama/kurallar";
import { firmaAc, hesapAc, hesaplariSil, rolVer, sunucu, ziyaretci, type Hesap } from "./yardimci";

const admin = sunucu();
const PDF = new TextEncoder().encode("%PDF-1.4\n%örnek\n");

afterAll(hesaplariSil);

describe("kayıtta rol seçimi", () => {
  const roller = async (id: string) => {
    const { data } = await admin.from("kullanici_rolleri").select("rol").eq("kullanici_id", id);
    return data!.map(({ rol }) => rol).sort();
  };

  it("birden fazla rol verilir, yinelenen rol tek kez yazılır", async () => {
    const hesap = await hesapAc(null, { roller: ["alici", "uretici", "alici"] });
    expect(await roller(hesap.id)).toEqual(["alici", "uretici"]);
  });

  it("yönetici ve bilinmeyen rol yok sayılır", async () => {
    const hesap = await hesapAc(null, { roller: ["yonetici", "toptanci", "patron", 5, null] });
    expect(await roller(hesap.id)).toEqual(["toptanci"]);
  });

  it("dizi olmayan değer kaydı bozmaz", async () => {
    const hesap = await hesapAc(null, { roller: "yonetici" });
    expect(await roller(hesap.id)).toEqual([]);
  });
});

describe("hız sınırı", () => {
  const anahtar = `test:${randomUUID()}`;
  afterAll(async () => {
    await admin.from("hiz_sinirlari").delete().like("anahtar", "test:%");
  });
  const dene = (ad = anahtar, sinir = 3) =>
    admin.rpc("hiz_siniri_dene", { p_anahtar: ad, p_sinir: sinir, p_saniye: 60 });

  it("sınıra kadar izin verir, sonra reddeder; süre dolunca sıfırlanır", async () => {
    for (let i = 0; i < 3; i++) expect((await dene()).data).toBe(true);
    expect((await dene()).data).toBe(false);

    // Süreyi veritabanının saati belirler; bu bilgisayarın saatinden birkaç saniye geride
    // kalabilir. Bu yüzden "bir saniye önce" değil, kesin geçmiş bir an yazılır.
    await admin
      .from("hiz_sinirlari")
      .update({ bitis: new Date(Date.now() - 3_600_000).toISOString() })
      .eq("anahtar", anahtar);
    expect((await dene()).data).toBe(true);
  });

  it("eşzamanlı denemelerde sınır aşılmaz", async () => {
    const ad = `test:${randomUUID()}`;
    const sonuclar = await Promise.all(Array.from({ length: 10 }, () => dene(ad, 4)));
    expect(sonuclar.filter(({ data }) => data === true)).toHaveLength(4);
  });

  it("ziyaretçi ve kullanıcı sayaca erişemez", async () => {
    const hesap = await hesapAc("alici");
    for (const istemci of [ziyaretci(), hesap.istemci]) {
      expect((await istemci.from("hiz_sinirlari").select("id")).error?.code).toBe("42501");
      expect((await istemci.from("hiz_sinirlari").delete().eq("anahtar", anahtar)).error?.code).toBe("42501");
      const cagri = await istemci.rpc("hiz_siniri_dene", { p_anahtar: "x", p_sinir: 1, p_saniye: 1 });
      expect(cagri.error?.code).toBe("42501");
    }
  });
});

describe("doğrulama başvurusu", () => {
  let sahip: Hesap;
  let baska: Hesap;
  let yonetici: Hesap;
  let firmaId: string;
  let levha: string;

  beforeAll(async () => {
    sahip = await hesapAc("uretici");
    baska = await hesapAc("uretici");
    yonetici = await hesapAc("alici");
    await rolVer(yonetici.id, "yonetici");
    firmaId = await firmaAc(sahip.id);
    levha = `${sahip.id}/${randomUUID()}.pdf`;
    const { error } = await sahip.istemci.storage
      .from("vergi-levhalari")
      .upload(levha, PDF, { contentType: "application/pdf" });
    expect(error).toBeNull();
  });
  afterAll(async () => {
    await admin.storage.from("vergi-levhalari").remove([levha]);
  });

  const basvur = (ek: { vergi_no?: string; levha_yolu?: string } = {}) =>
    sahip.istemci.from("dogrulama_basvurulari").insert({
      firma_id: firmaId,
      basvuran_id: sahip.id,
      vergi_no: "1234567890",
      vergi_dairesi: "Bursa Vergi Dairesi",
      levha_yolu: levha,
      ...ek,
    });

  it("geçersiz vergi numarası API'ye doğrudan yazılsa da reddedilir", async () => {
    for (const vergi_no of ["1234567891", "0000000000", "10000000147"]) {
      expect((await basvur({ vergi_no })).error?.code, vergi_no).toBe("42501");
    }
  });

  it("veritabanı ve uygulama aynı sağlama kuralını kullanır", async () => {
    const numaralar = [
      ...Array.from({ length: 10 }, (_, i) => `987654321${i}`),
      ...Array.from({ length: 10 }, (_, i) => `404040404${i}`),
      ...Array.from({ length: 10 }, (_, i) => `1000000014${i}`),
      ...Array.from({ length: 10 }, (_, i) => `100000001${i}6`),
    ];
    const sonuclar = await Promise.all(
      numaralar.map((p_no) => admin.rpc("vergi_no_gecerli", { p_no })),
    );
    expect(sonuclar.map(({ data }) => data)).toEqual(numaralar.map(vergiNoGecerli));
  });

  it("başkasının klasöründeki dosya başvuruya bağlanamaz", async () => {
    expect((await basvur({ levha_yolu: `${baska.id}/levha.pdf` })).error?.code).toBe("42501");
  });

  it("başka firma, yolu bilse de levha için imzalı bağlantı alamaz", async () => {
    expect((await basvur()).error).toBeNull();
    for (const istemci of [baska.istemci, ziyaretci()]) {
      const imza = await istemci.storage.from("vergi-levhalari").createSignedUrl(levha, 60);
      expect(imza.data).toBeNull();
    }
    const satir = await baska.istemci.from("dogrulama_basvurulari").select("levha_yolu").eq("firma_id", firmaId);
    expect(satir.data).toEqual([]);

    for (const istemci of [sahip.istemci, yonetici.istemci]) {
      const imza = await istemci.storage.from("vergi-levhalari").createSignedUrl(levha, 60);
      expect(imza.error).toBeNull();
      expect((await fetch(imza.data!.signedUrl)).status).toBe(200);
    }
  });

  it("inceleme sürerken ve onaydan sonra firma adı değişmez, diğer alanlar değişir", async () => {
    const adDegistir = () => sahip.istemci.from("firmalar").update({ ad: "Büyük Holding A.Ş." }).eq("id", firmaId);
    expect((await adDegistir()).error?.code).toBe("42501");

    const onay = await yonetici.istemci
      .from("dogrulama_basvurulari")
      .update({ durum: "onaylandi" })
      .eq("firma_id", firmaId)
      .select("id");
    expect(onay.data).toHaveLength(1);
    expect((await adDegistir()).error?.code).toBe("42501");

    const diger = await sahip.istemci
      .from("firmalar")
      .update({ ad: "Test Üretim Ltd. Şti.", ilce: "Nilüfer" })
      .eq("id", firmaId)
      .select("ilce");
    expect(diger.data).toEqual([{ ilce: "Nilüfer" }]);
  });

  it("doğrulanmış firma yeniden başvuramaz", async () => {
    expect((await basvur()).error?.code).toBe("42501");
  });
});
