import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anlasmaKur, hesapAc, hesaplariSil, rolVer, sunucu, ziyaretci, type AnlasmaKurulumu, type Hesap } from "./yardimci";

const admin = sunucu();

// Küçük, geçerli bir PNG (1x1 piksel) ve PDF başlığı.
const PNG = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  ),
);
const PDF = new TextEncoder().encode("%PDF-1.4\n%örnek\n");

describe("dosya depoları", () => {
  let k: AnlasmaKurulumu;
  let yonetici: Hesap;

  beforeAll(async () => {
    k = await anlasmaKur();
    yonetici = await hesapAc("alici");
    await rolVer(yonetici.id, "yonetici");
  });

  afterAll(async () => {
    for (const [depo, yollar] of Object.entries({
      "vergi-levhalari": [`${k.saglayici.id}/levha.pdf`],
      dekontlar: [`${k.alici.id}/${k.anlasmaId}/dekont.pdf`],
      "urun-gorselleri": [`${k.saglayici.id}/gorsel.png`],
    })) {
      await admin.storage.from(depo).remove(yollar);
    }
    await hesaplariSil();
  });

  it("üç depo beklenen görünürlük ve sınırlarla kurulmuştur", async () => {
    const { data } = await admin.storage.listBuckets();
    const depolar = Object.fromEntries(data!.map((d) => [d.id, d]));
    expect(depolar["vergi-levhalari"].public).toBe(false);
    expect(depolar["dekontlar"].public).toBe(false);
    expect(depolar["urun-gorselleri"].public).toBe(true);
    for (const ad of ["vergi-levhalari", "dekontlar", "urun-gorselleri"]) {
      expect(depolar[ad].file_size_limit).toBe(5 * 1024 * 1024);
    }
  });

  describe("vergi-levhalari (özel)", () => {
    it("sahibi kendi klasörüne yükler, başkasının klasörüne yükleyemez", async () => {
      const iyi = await k.saglayici.istemci.storage
        .from("vergi-levhalari")
        .upload(`${k.saglayici.id}/levha.pdf`, PDF, { contentType: "application/pdf" });
      expect(iyi.error).toBeNull();
      const kotu = await k.saglayici.istemci.storage
        .from("vergi-levhalari")
        .upload(`${k.alici.id}/levha.pdf`, PDF, { contentType: "application/pdf" });
      expect(kotu.error).not.toBeNull();
    });

    it("yalnızca sahibi ve yönetici indirir; ilgisiz kullanıcı ve ziyaretçi indiremez", async () => {
      const yol = `${k.saglayici.id}/levha.pdf`;
      for (const hesap of [k.saglayici, yonetici]) {
        const { data, error } = await hesap.istemci.storage.from("vergi-levhalari").download(yol);
        expect(error).toBeNull();
        expect(data?.size).toBeGreaterThan(0);
      }
      const baska = await k.disari.istemci.storage.from("vergi-levhalari").download(yol);
      expect(baska.error).not.toBeNull();
      const anonim = await ziyaretci().storage.from("vergi-levhalari").download(yol);
      expect(anonim.error).not.toBeNull();
      const imza = await ziyaretci().storage.from("vergi-levhalari").createSignedUrl(yol, 60);
      expect(imza.error).not.toBeNull();
    });

    it("imzalı bağlantıyı yalnızca yetkili kullanıcı üretir", async () => {
      const { data, error } = await k.saglayici.istemci.storage
        .from("vergi-levhalari")
        .createSignedUrl(`${k.saglayici.id}/levha.pdf`, 300);
      expect(error).toBeNull();
      expect(data?.signedUrl).toContain("token=");
    });

    it("izinsiz dosya türü reddedilir", async () => {
      const { error } = await k.saglayici.istemci.storage
        .from("vergi-levhalari")
        .upload(`${k.saglayici.id}/zararli.html`, new TextEncoder().encode("<script>1</script>"), {
          contentType: "text/html",
        });
      expect(error).not.toBeNull();
    });

    it("5 MB üstü dosya reddedilir", async () => {
      const buyuk = new Uint8Array(5 * 1024 * 1024 + 1);
      const { error } = await k.saglayici.istemci.storage
        .from("vergi-levhalari")
        .upload(`${k.saglayici.id}/buyuk.pdf`, buyuk, { contentType: "application/pdf" });
      expect(error).not.toBeNull();
    });
  });

  describe("dekontlar (özel)", () => {
    const yol = () => `${k.alici.id}/${k.anlasmaId}/dekont.pdf`;

    it("yalnızca alıcı kendi anlaşmasının klasörüne yükler", async () => {
      const iyi = await k.alici.istemci.storage
        .from("dekontlar")
        .upload(yol(), PDF, { contentType: "application/pdf" });
      expect(iyi.error).toBeNull();

      const saglayici = await k.saglayici.istemci.storage
        .from("dekontlar")
        .upload(`${k.saglayici.id}/${k.anlasmaId}/dekont2.pdf`, PDF, { contentType: "application/pdf" });
      expect(saglayici.error).not.toBeNull();

      const baskasininAnlasmasi = await k.disari.istemci.storage
        .from("dekontlar")
        .upload(`${k.disari.id}/${k.anlasmaId}/dekont3.pdf`, PDF, { contentType: "application/pdf" });
      expect(baskasininAnlasmasi.error).not.toBeNull();
    });

    it("taraflar ve yönetici indirir; ilgisiz kullanıcı ve ziyaretçi indiremez", async () => {
      for (const hesap of [k.alici, k.saglayici, yonetici]) {
        const { error } = await hesap.istemci.storage.from("dekontlar").download(yol());
        expect(error).toBeNull();
      }
      const disari = await k.disari.istemci.storage.from("dekontlar").download(yol());
      expect(disari.error).not.toBeNull();
      const anonim = await ziyaretci().storage.from("dekontlar").download(yol());
      expect(anonim.error).not.toBeNull();
    });
  });

  describe("urun-gorselleri (herkese açık okuma)", () => {
    const yol = () => `${k.saglayici.id}/gorsel.png`;

    it("sahibi yükler; ziyaretçi herkese açık adresten okur", async () => {
      const yukle = await k.saglayici.istemci.storage
        .from("urun-gorselleri")
        .upload(yol(), PNG, { contentType: "image/png" });
      expect(yukle.error).toBeNull();

      const { data } = ziyaretci().storage.from("urun-gorselleri").getPublicUrl(yol());
      const yanit = await fetch(data.publicUrl);
      expect(yanit.status).toBe(200);
    });

    it("başkasının klasörüne yüklenemez, başkasının görseli silinemez", async () => {
      const yukle = await k.disari.istemci.storage
        .from("urun-gorselleri")
        .upload(`${k.saglayici.id}/sahte.png`, PNG, { contentType: "image/png" });
      expect(yukle.error).not.toBeNull();

      await k.disari.istemci.storage.from("urun-gorselleri").remove([yol()]);
      const hala = await admin.storage.from("urun-gorselleri").download(yol());
      expect(hala.error).toBeNull();
    });

    it("PDF görsel deposuna yüklenemez; ziyaretçi yükleyemez", async () => {
      const pdf = await k.saglayici.istemci.storage
        .from("urun-gorselleri")
        .upload(`${k.saglayici.id}/belge.pdf`, PDF, { contentType: "application/pdf" });
      expect(pdf.error).not.toBeNull();
      const anonim = await ziyaretci().storage
        .from("urun-gorselleri")
        .upload(`${k.saglayici.id}/anonim.png`, PNG, { contentType: "image/png" });
      expect(anonim.error).not.toBeNull();
    });
  });
});
