import { randomUUID } from "node:crypto";
import { expect, test } from "./duzenek";
import { yonetim } from "./yardimci";

const FIRMALAR = [
  { ad: "Anadolu Çanta Üretim A.Ş.", fiyat: "48,50", sure: "12" },
  { ad: "Bursa Örme Tekstil Ltd. Şti.", fiyat: "42,00", sure: "30" },
  { ad: "Çukurova Bez İşleri", fiyat: "45,75", sure: "20" },
];

test("talep → üç teklif → karşılaştırma → kabul", async ({ hesap, oturum }) => {
  const ek = randomUUID().slice(0, 8);
  const alici = await hesap(["alici"]);
  const ureticiler = await Promise.all(
    FIRMALAR.map((firma) => hesap(["uretici"], { firma: { ad: `${firma.ad} ${ek}`, dogrulandi: true } })),
  );
  const baslik = `Logolu bez çanta ${ek}`;

  // 1. Alıcı talebi formla açar.
  const aliciSayfasi = await oturum(alici, "/gonderi/yeni");
  await aliciSayfasi.getByRole("radio", { name: /Üretim talebi/ }).check();
  await aliciSayfasi.getByLabel("Başlık").fill(baslik);
  await aliciSayfasi.getByLabel("Açıklama").fill("35x40 cm ham bez, tek renk logo baskısı, uzun sap. Koli içinde teslim.");
  await aliciSayfasi.getByLabel("Kategori").selectOption({ label: "Tekstil ve Konfeksiyon" });
  await aliciSayfasi.getByLabel("Adet").fill("1000");
  await aliciSayfasi.getByLabel("Şehir").selectOption("İstanbul");
  await aliciSayfasi.getByRole("radio", { name: /Herkes/ }).check();
  await aliciSayfasi.getByRole("button", { name: "İlanı yayınla" }).click();
  await expect(aliciSayfasi.getByRole("heading", { level: 1, name: baslik })).toBeVisible();
  const gonderiId = /\/gonderi\/([0-9a-f-]{36})/.exec(aliciSayfasi.url())?.[1];
  expect(gonderiId).toBeTruthy();

  // 2. Üç üretici ayrı oturumlarda teklif verir.
  await Promise.all(
    ureticiler.map(async (uretici, sira) => {
      const sayfa = await oturum(uretici, `/gonderi/${gonderiId}`);
      await sayfa.getByRole("link", { name: "Teklif ver" }).click();
      await sayfa.getByLabel("Birim fiyat (₺)").fill(FIRMALAR[sira].fiyat);
      await sayfa.getByLabel("En az adet").fill("500");
      await sayfa.getByLabel("Kalıp maliyeti (₺)").fill("0");
      await sayfa.getByRole("radio", { name: "Hayır" }).check();
      await sayfa.getByLabel("Teslim süresi (gün)").fill(FIRMALAR[sira].sure);
      await sayfa.getByRole("button", { name: "Teklifi gönder" }).click();
      await expect(sayfa).toHaveURL(/\/tekliflerim/);
      await expect(sayfa.getByRole("main").getByRole("status")).toBeVisible();
    }),
  );

  // 3. Karşılaştırma: varsayılan sıra toplam maliyete göredir, süreye göre değişir.
  await aliciSayfasi.goto(`/gonderi/${gonderiId}/teklifler`);
  const firmaSirasi = () =>
    aliciSayfasi.getByRole("table").getByRole("rowheader").allInnerTexts();
  await expect.poll(firmaSirasi).toEqual([
    expect.stringContaining("Bursa Örme"),
    expect.stringContaining("Çukurova"),
    expect.stringContaining("Anadolu"),
  ]);
  await aliciSayfasi.getByRole("navigation", { name: "Sıralama" }).getByRole("link", { name: /süre/i }).click();
  await expect.poll(firmaSirasi).toEqual([
    expect.stringContaining("Anadolu"),
    expect.stringContaining("Çukurova"),
    expect.stringContaining("Bursa Örme"),
  ]);

  // 4. En ucuz teklif kabul edilir; anlaşma açılır.
  await aliciSayfasi.getByRole("table").getByRole("button", { name: /Kabul et\s*: Bursa Örme/ }).click();
  await aliciSayfasi.getByRole("button", { name: "Evet, kabul et" }).click();
  await expect(aliciSayfasi).toHaveURL(/\/anlasmalar\/[0-9a-f-]{36}/);
  await expect(aliciSayfasi.getByRole("main").getByRole("status")).toHaveText("Teklifi kabul ettiniz ve anlaşma oluştu.");
  // Kapora %30: 1.000 adet × 42,00 ₺.
  await expect(aliciSayfasi.getByRole("main")).toContainText("12.600,00 ₺");

  const { data } = await yonetim().from("teklifler").select("durum, veren_id").eq("gonderi_id", gonderiId!);
  const durumlar = Object.fromEntries((data ?? []).map((satir) => [satir.veren_id, satir.durum]));
  expect(durumlar[ureticiler[1].id]).toBe("kabul");
});
