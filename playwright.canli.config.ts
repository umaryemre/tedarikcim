import { defineConfig, devices } from "@playwright/test";

// Canlı duman testi: `npm run test:canli` (docs/YAYIN.md → "Canlı duman testi").
// Verilen adrese oturum açarak gider; uygulamayı derlemez, veritabanına doğrudan bağlanmaz.
// Hesaplar ortam değişkeninden gelir, depoya yazılmaz:
//   CANLI_ADRES              https://alan.adi (yerel prova: http://localhost:3100)
//   CANLI_ORNEK_PAROLA       örnek hesapların canlı parolası (canli:ornek-veri ile verilen)
//   CANLI_YONETICI_EPOSTA    gerçek yönetici hesabı
//   CANLI_YONETICI_PAROLA
// Test, örnek hesaplarla "[Duman testi]" başlıklı bir talep, teklif ve anlaşma açar.
const adres = process.env.CANLI_ADRES?.trim();
if (!adres) throw new Error("CANLI_ADRES tanımlı değil (ör. https://alan.adi).");

export default defineConfig({
  testDir: "e2e-canli",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 20_000 },
  reporter: [["list"]],
  use: {
    baseURL: adres,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "masaustu", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    // Telefon benzetimi; gerçek cihaz denemesinin yerini tutmaz (docs/YAYIN.md).
    { name: "telefon", use: { ...devices["Pixel 7"], viewport: { width: 360, height: 780 } } },
  ],
});
