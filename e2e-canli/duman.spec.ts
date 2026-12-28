import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";

// Canlı duman testi. Ayar ve ortam değişkenleri: playwright.canli.config.ts
const ALAN = "@ornek.tedarikcim.test";
const ORNEK_PAROLA = process.env.CANLI_ORNEK_PAROLA ?? "";
const HESAPLAR = {
  alici: { eposta: `demo.alici${ALAN}`, parola: ORNEK_PAROLA, menu: "Anlaşmalarım", yok: "Tekliflerim" },
  uretici: { eposta: `demo.uretici${ALAN}`, parola: ORNEK_PAROLA, menu: "Tekliflerim", yok: "Yönetim" },
  toptanci: { eposta: `demo.toptanci${ALAN}`, parola: ORNEK_PAROLA, menu: "Tekliflerim", yok: "Yönetim" },
  yonetici: {
    eposta: process.env.CANLI_YONETICI_EPOSTA ?? "",
    parola: process.env.CANLI_YONETICI_PAROLA ?? "",
    menu: "Yönetim",
    yok: "Tekliflerim",
  },
} as const;
type Rol = keyof typeof HESAPLAR;

const DEKONT = {
  name: "duman-testi-dekont.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"),
};

async function girisYap(browser: Browser, rol: Rol, donus = "/akis"): Promise<Page> {
  const { eposta, parola } = HESAPLAR[rol];
  test.skip(!eposta || !parola, `${rol} hesabının bilgisi verilmedi`);
  const sayfa = await (await browser.newContext()).newPage();
  await sayfa.goto(`/giris?donus=${encodeURIComponent(donus)}`);
  await sayfa.getByLabel("E-posta").fill(eposta);
  await sayfa.getByLabel("Parola", { exact: true }).fill(parola);
  await sayfa.getByRole("button", { name: "Giriş yap" }).click();
  await expect(sayfa).not.toHaveURL(/\/giris/);
  return sayfa;
}

test.describe("dört rolle giriş", () => {
  for (const rol of Object.keys(HESAPLAR) as Rol[]) {
    test(`${rol} giriş yapar ve kendi menüsünü görür`, async ({ browser }) => {
      const sayfa = await girisYap(browser, rol);
      const menu = sayfa.getByRole("navigation", { name: "Ana menü" });
      await expect(menu.getByRole("link", { name: HESAPLAR[rol].menu })).toHaveCount(1);
      await expect(menu.getByRole("link", { name: HESAPLAR[rol].yok })).toHaveCount(0);
      // Sayfa yatay taşmaz (telefon projesinde 360 px).
      const tasma = await sayfa.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(tasma).toBeLessThanOrEqual(0);
      if (rol === "yonetici") {
        await sayfa.goto("/yonetim");
        await expect(sayfa.getByRole("heading", { level: 1 })).toBeVisible();
      }
      await sayfa.context().close();
    });
  }
});

test.describe("akış", () => {
  test.skip(({ isMobile }) => isMobile, "veri yazan akış yalnızca masaüstünde, bir kez çalışır");

  test("yapay zekâ önerisi çalışıyor ya da kapalı olduğunu söylüyor", async ({ browser }) => {
    const sayfa = await girisYap(browser, "alici", "/gonderi/yeni");
    await sayfa.getByRole("radio", { name: /Üretim talebi/ }).check();
    const kapali = sayfa.getByText("Yapay zekâ önerisi şu anda kapalı").first();
    if (await kapali.isVisible()) {
      test.info().annotations.push({ type: "yapay zekâ", description: "kapalı (VENICE_API_KEY yok)" });
      await sayfa.context().close();
      return;
    }
    await sayfa
      .getByLabel("Açıklama")
      .fill("Ofis için 250 adet, 140x70 cm elektrikli yükselen masa istiyoruz; çelik iskelet, MDF tabla.");
    await sayfa.getByRole("button", { name: "Öneri al" }).click();
    await expect(sayfa.getByText(/Öneri hazır/)).toBeVisible({ timeout: 90_000 });
    await sayfa.getByLabel("Başlık").fill("Elektrikli yükselen ofis masası");
    await sayfa.getByRole("button", { name: "Parçalara ayır" }).click();
    await expect(sayfa.getByRole("button", { name: "Parçaları listeye ekle" })).toBeVisible({ timeout: 90_000 });
    test.info().annotations.push({ type: "yapay zekâ", description: "talep ve parça önerisi geldi" });
    await sayfa.context().close();
  });

  test("talep → teklif → kabul → kapora ve dekont → anlık mesaj", async ({ browser }) => {
    const ek = randomUUID().slice(0, 6);
    const baslik = `[Duman testi] Logolu bez çanta ${ek}`;

    // 1. Alıcı talep açar.
    const a = await girisYap(browser, "alici", "/gonderi/yeni");
    await a.getByRole("radio", { name: /Üretim talebi/ }).check();
    await a.getByLabel("Başlık").fill(baslik);
    await a.getByLabel("Açıklama").fill("Canlı duman testi: 35x40 cm ham bez, tek renk logo baskısı. Gerçek sipariş değildir.");
    await a.getByLabel("Kategori").selectOption({ label: "Tekstil ve Konfeksiyon" });
    await a.getByLabel("Adet").fill("500");
    await a.getByLabel("Şehir").selectOption("İstanbul");
    await a.getByRole("radio", { name: /Herkes/ }).check();
    await a.getByRole("button", { name: "İlanı yayınla" }).click();
    await expect(a.getByRole("heading", { level: 1, name: baslik })).toBeVisible();
    const gonderiYolu = new URL(a.url()).pathname;

    // 2. Üretici teklif verir.
    const u = await girisYap(browser, "uretici", gonderiYolu);
    await u.getByRole("link", { name: "Teklif ver" }).click();
    await u.getByLabel("Birim fiyat (₺)").fill("42,00");
    await u.getByLabel("En az adet").fill("500");
    await u.getByLabel("Kalıp maliyeti (₺)").fill("0");
    await u.getByRole("radio", { name: "Hayır" }).check();
    await u.getByLabel("Teslim süresi (gün)").fill("20");
    await u.getByRole("button", { name: "Teklifi gönder" }).click();
    await expect(u).toHaveURL(/\/tekliflerim/);

    // 3. Alıcı kabul eder; anlaşma açılır.
    await a.goto(`${gonderiYolu}/teklifler`);
    await a.getByRole("button", { name: /Kabul et\s*:/ }).first().click();
    await a.getByRole("button", { name: "Evet, kabul et" }).click();
    await expect(a).toHaveURL(/\/anlasmalar\/[0-9a-f-]{36}/);
    const anlasmaYolu = new URL(a.url()).pathname;

    // 4. İlk sipariş adımı: kapora, dekont yüklenerek bildirilir (dosya yükleme).
    await a.getByLabel(/Dekont/).setInputFiles(DEKONT);
    await a.getByRole("button", { name: "Kaporayı gönderdim" }).click();
    await expect(a.getByRole("main")).toContainText(/Sıra üreticide/);

    // 5. Anlık mesaj: üretici sayfayı yenilemeden alıcının mesajını görür.
    await a.getByRole("main").getByRole("button", { name: /Mesaj yaz/ }).first().click();
    await expect(a).toHaveURL(/\/mesajlar\/[0-9a-f-]{36}/);
    await u.goto(new URL(a.url()).pathname);
    await expect(u.getByPlaceholder("Mesaj yazın")).toBeVisible();
    const mesaj = `Duman testi mesajı ${ek}`;
    await a.getByPlaceholder("Mesaj yazın").fill(mesaj);
    await a.getByRole("button", { name: "Gönder" }).click();
    await expect(u.getByText(mesaj)).toBeVisible();

    test.info().annotations.push({ type: "kayıtlar", description: `${gonderiYolu} ve ${anlasmaYolu}` });
    await a.context().close();
    await u.context().close();
  });
});
