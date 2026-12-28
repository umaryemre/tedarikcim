import { expect, test } from "./duzenek";
import { anlasmaKur, talepAc, teklifYaz, yonetim } from "./yardimci";

test.describe("çift gönderim ve eşzamanlılık", () => {
  test("kapora düğmesine çift basınca tek kayıt oluşur", async ({ hesap, oturum }) => {
    const alici = await hesap(["alici"]);
    const uretici = await hesap(["uretici"], { firma: { ad: "Çift Tık Ltd.", dogrulandi: true } });
    const { anlasmaId } = await anlasmaKur(alici.id, uretici.id);
    const a = await oturum(alici, `/anlasmalar/${anlasmaId}`);
    await a.getByRole("button", { name: "Kaporayı gönderdim" }).dblclick();
    await expect(a.getByRole("main")).toContainText(/Sıra üreticide/);
    const { count } = await yonetim()
      .from("kapora_kayitlari")
      .select("id", { count: "exact", head: true })
      .eq("anlasma_id", anlasmaId);
    expect(count).toBe(1);
  });

  test("teklif formunda çift basınca tek teklif oluşur", async ({ hesap, oturum }) => {
    const alici = await hesap(["alici"]);
    const uretici = await hesap(["uretici"], { firma: { ad: "Hızlı Parmak Üretim", dogrulandi: true } });
    const gonderiId = await talepAc(alici.id);
    const u = await oturum(uretici, `/gonderi/${gonderiId}/teklifler/yeni`);
    await u.getByLabel("Birim fiyat (₺)").fill("40");
    await u.getByLabel("En az adet").fill("100");
    await u.getByRole("radio", { name: "Hayır" }).check();
    await u.getByLabel("Teslim süresi (gün)").fill("15");
    await u.getByRole("button", { name: "Teklifi gönder" }).dblclick();
    await expect(u).toHaveURL(/\/tekliflerim/);
    const { count } = await yonetim()
      .from("teklifler")
      .select("id", { count: "exact", head: true })
      .eq("gonderi_id", gonderiId);
    expect(count).toBe(1);
  });

  test("iki sekmede iki farklı teklifi kabul etmek: ikincisi anlaşılır iletiyle reddedilir", async ({ hesap, oturum }) => {
    const alici = await hesap(["alici"]);
    const u1 = await hesap(["uretici"], { firma: { ad: "Birinci Sekme A.Ş.", dogrulandi: true } });
    const u2 = await hesap(["uretici"], { firma: { ad: "İkinci Sekme A.Ş.", dogrulandi: true } });
    const gonderiId = await talepAc(alici.id);
    await teklifYaz(gonderiId, u1.id, { birim_fiyat_kurus: 4000 });
    await teklifYaz(gonderiId, u2.id, { birim_fiyat_kurus: 4100 });

    const sekme1 = await oturum(alici, `/gonderi/${gonderiId}/teklifler`);
    const sekme2 = await sekme1.context().newPage();
    await sekme2.goto(`/gonderi/${gonderiId}/teklifler`);

    await sekme1.getByRole("table").getByRole("button", { name: /Kabul et\s*: Birinci/ }).click();
    await sekme1.getByRole("button", { name: "Evet, kabul et" }).click();
    await expect(sekme1).toHaveURL(/\/anlasmalar\//);

    await sekme2.getByRole("table").getByRole("button", { name: /Kabul et\s*: İkinci/ }).click();
    await sekme2.getByRole("button", { name: "Evet, kabul et" }).click();
    await expect(sekme2.getByRole("alertdialog").getByRole("alert")).toBeVisible();
    const { count } = await yonetim()
      .from("anlasmalar")
      .select("id", { count: "exact", head: true })
      .eq("gonderi_id", gonderiId);
    expect(count).toBe(1);
  });

  test("iki sekmede aynı adım: ikinci sekme güncel olmadığını söyler", async ({ hesap, oturum }) => {
    const alici = await hesap(["alici"]);
    const uretici = await hesap(["uretici"], { firma: { ad: "Eşzamanlı Üretim", dogrulandi: true } });
    const { anlasmaId } = await anlasmaKur(alici.id, uretici.id);
    const a = await oturum(alici, `/anlasmalar/${anlasmaId}`);
    await a.getByRole("button", { name: "Kaporayı gönderdim" }).click();
    await expect(a.getByRole("main")).toContainText(/Sıra üreticide/);

    const s1 = await oturum(uretici, `/anlasmalar/${anlasmaId}`);
    const s2 = await s1.context().newPage();
    await s2.goto(`/anlasmalar/${anlasmaId}`);
    for (const sekme of [s1, s2]) {
      await sekme.getByRole("main").getByRole("button", { name: "Kaporayı aldım", exact: true }).click();
      await sekme.getByRole("alertdialog").getByRole("button", { name: "Evet, aldım" }).click();
    }
    await expect(s2.getByRole("alertdialog").getByRole("alert")).toContainText("Sipariş siz bakarken değişti");
    const { data } = await yonetim().from("anlasma_olaylari").select("yeni_durum").eq("anlasma_id", anlasmaId);
    expect((data ?? []).filter((olay) => olay.yeni_durum === "kapora_onaylandi")).toHaveLength(1);
  });
});

test.describe("oturum ve girdiler", () => {
  test("süresi dolmuş oturumla gönderilen form: yazılanlar kaybolmaz, giriş istenir", async ({ hesap, oturum }) => {
    const alici = await hesap(["alici"]);
    const a = await oturum(alici, "/gonderi/yeni");
    await a.getByRole("radio", { name: /Üretim talebi/ }).check();
    await a.getByLabel("Başlık").fill("Oturum süresi dolan talep");
    await a.getByLabel("Açıklama").fill("Bu metin oturum kapansa da ekranda kalmalı.");
    await a.getByLabel("Kategori").selectOption({ label: "Mobilya" });
    await a.getByLabel("Adet").fill("50");
    await a.getByLabel("Şehir").selectOption("Ankara");
    await a.getByRole("radio", { name: /Herkes/ }).check();
    await a.context().clearCookies();
    await a.getByRole("button", { name: "İlanı yayınla" }).click();
    await expect(a.getByRole("main").getByRole("alert")).toContainText("Oturumunuz kapanmış");
    await expect(a.getByLabel("Başlık")).toHaveValue("Oturum süresi dolan talep");
  });

  test("uzun metin, emoji, Türkçe karakter, sıfır ve aşırı büyük sayı", async ({ hesap, oturum }) => {
    const alici = await hesap(["alici"]);
    const a = await oturum(alici, "/gonderi/yeni");
    const baslik = `İĞNE-İPLİK ışığı ÇÖĞÜŞ 🧵🪡 ${"ç".repeat(200)}`;
    await a.getByRole("radio", { name: /Üretim talebi/ }).check();
    await a.getByLabel("Başlık").fill(baslik);
    // Alan sınırı (160) tarayıcıda uygulanır.
    expect((await a.getByLabel("Başlık").inputValue()).length).toBeLessThanOrEqual(160);
    await a.getByLabel("Açıklama").fill("Uzun açıklama 🙂 ğüşiöç ".repeat(400));
    await a.getByLabel("Kategori").selectOption({ label: "Tekstil ve Konfeksiyon" });
    await a.getByLabel("Şehir").selectOption("İzmir");
    await a.getByRole("radio", { name: /Herkes/ }).check();

    const adet = a.getByLabel("Adet");
    for (const deger of ["0", "-5", "99999999999", "1,5", "abc"]) {
      await adet.fill(deger);
      await a.getByRole("button", { name: "İlanı yayınla" }).click();
      await expect(adet, deger).toHaveAttribute("aria-invalid", "true");
      await expect(adet, deger).toBeFocused();
      const hata = await a.locator(`#${await adet.getAttribute("id")}-hata`).innerText();
      expect(hata, deger).toMatch(/[a-zçğıöşü]/i);
      expect(hata, deger).not.toMatch(/Invalid|Expected|NaN|undefined/);
    }
    await adet.fill("1000");
    await a.getByRole("button", { name: "İlanı yayınla" }).click();
    await expect(a.getByRole("heading", { level: 1 })).toContainText("İĞNE-İPLİK ışığı ÇÖĞÜŞ 🧵🪡");

    // Türkçe büyük/küçük harf duyarsız arama ilanı bulur.
    await a.goto(`/akis?ara=${encodeURIComponent("iğne-iplik ışığı")}`);
    await expect(a.getByRole("main").getByText(/İĞNE-İPLİK ışığı/).first()).toBeVisible();
    // Sayfa yatayda taşmaz.
    const tasma = await a.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(tasma).toBeLessThanOrEqual(0);
  });

  test("teklifte sıfır ve aşırı büyük fiyat Türkçe hatayla reddedilir", async ({ hesap, oturum }) => {
    const alici = await hesap(["alici"]);
    const uretici = await hesap(["uretici"], { firma: { ad: "Sınır Değer Üretim", dogrulandi: true } });
    const gonderiId = await talepAc(alici.id);
    const u = await oturum(uretici, `/gonderi/${gonderiId}/teklifler/yeni`);
    await u.getByLabel("En az adet").fill("100");
    await u.getByRole("radio", { name: "Hayır" }).check();
    await u.getByLabel("Teslim süresi (gün)").fill("0");
    const fiyat = u.getByLabel("Birim fiyat (₺)");
    for (const deger of ["0", "999999999999", "12,345"]) {
      await fiyat.fill(deger);
      await u.getByRole("button", { name: "Teklifi gönder" }).click();
      await expect(fiyat, deger).toHaveAttribute("aria-invalid", "true");
    }
    await expect(u.getByLabel("Teslim süresi (gün)")).toHaveAttribute("aria-invalid", "true");
    const { count } = await yonetim()
      .from("teklifler")
      .select("id", { count: "exact", head: true })
      .eq("gonderi_id", gonderiId);
    expect(count).toBe(0);
  });
});

test.describe("ağ sorunları", () => {
  test.use({ beklenenHatalar: [/Failed to fetch|ERR_INTERNET_DISCONNECTED|ERR_FAILED|net::/] });

  test("yarıda kesilen gönderim: anlaşılır ileti, yeniden denenince kaydolur", async ({ hesap, oturum }) => {
    const alici = await hesap(["alici"]);
    const uretici = await hesap(["uretici"], { firma: { ad: "Kesik Bağlantı Ltd.", dogrulandi: true } });
    const { anlasmaId } = await anlasmaKur(alici.id, uretici.id);
    const a = await oturum(alici, `/anlasmalar/${anlasmaId}`);
    await a.getByLabel(/Dekont/).setInputFiles({
      name: "dekont.png",
      mimeType: "image/png",
      buffer: Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(2048)]),
    });
    let kesildi = false;
    await a.route("**/anlasmalar/**", async (rota) => {
      if (!kesildi && rota.request().method() === "POST") {
        kesildi = true;
        return rota.abort("connectionreset");
      }
      return rota.fallback();
    });
    await a.getByRole("button", { name: "Kaporayı gönderdim" }).click();
    await expect(a.getByRole("main").getByRole("alert")).toContainText("Sunucuya ulaşılamadı");
    await expect(a.getByRole("button", { name: "Kaporayı gönderdim" })).toBeEnabled();
    await a.getByRole("button", { name: "Kaporayı gönderdim" }).click();
    await expect(a.getByRole("main")).toContainText(/Sıra üreticide/);
  });

  test("çevrimdışıyken gönderim: veri kaybolmaz, bağlantı gelince gönderilir", async ({ hesap, oturum }) => {
    const alici = await hesap(["alici"]);
    const uretici = await hesap(["uretici"], { firma: { ad: "Çevrimdışı Ltd.", dogrulandi: true } });
    const gonderiId = await talepAc(alici.id);
    const u = await oturum(uretici, `/gonderi/${gonderiId}/teklifler/yeni`);
    await u.getByLabel("Birim fiyat (₺)").fill("38,90");
    await u.getByLabel("En az adet").fill("250");
    await u.getByRole("radio", { name: "Hayır" }).check();
    await u.getByLabel("Teslim süresi (gün)").fill("18");
    await u.context().setOffline(true);
    await u.getByRole("button", { name: "Teklifi gönder" }).click();
    await expect(u.getByRole("main").getByRole("alert")).toContainText("Sunucuya ulaşılamadı");
    await expect(u.getByLabel("Birim fiyat (₺)")).toHaveValue("38,90");
    await u.context().setOffline(false);
    await u.getByRole("button", { name: "Teklifi gönder" }).click();
    await expect(u).toHaveURL(/\/tekliflerim/);
  });
});

test("yavaş bağlantıda sayfaların kullanılabilir olma süresi", async ({ hesap, oturum }, bilgi) => {
  test.setTimeout(180_000);
  const alici = await hesap(["alici"]);
  const a = await oturum(alici, "/akis");
  // Yavaş 3G'ye yakın: 400 ms gecikme, 500 kbit/sn indirme, 250 kbit/sn yükleme.
  // Yükleniyor halinin (iskelet) gerçekten göründüğü kaydedilir.
  await a.addInitScript(() => {
    const w = window as unknown as { iskelet?: boolean };
    new MutationObserver(() => {
      if (document.querySelector("[data-yukleniyor], main .animate-pulse")) w.iskelet = true;
    }).observe(document, { childList: true, subtree: true });
  });
  const cdp = await a.context().newCDPSession(a);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 400,
    downloadThroughput: (500 * 1024) / 8,
    uploadThroughput: (250 * 1024) / 8,
  });
  const olcumler: string[] = [];
  for (const [yol, hazir] of [
    ["/akis", () => a.getByRole("main").getByRole("link").first()],
    ["/gonderi/yeni", () => a.getByRole("button", { name: "İlanı yayınla" })],
    ["/anlasmalar", () => a.getByRole("heading", { level: 1 })],
  ] as const) {
    const bas = Date.now();
    await a.goto(yol, { waitUntil: "commit" });
    await expect(hazir()).toBeVisible({ timeout: 30_000 });
    // Etkileşime hazır: React formu devraldı mı? Düğme odaklanabilir ve sayfa betikleri yüklendi.
    await a.waitForLoadState("load", { timeout: 60_000 });
    const sure = Date.now() - bas;
    const iskelet = await a.evaluate(() => Boolean((window as unknown as { iskelet?: boolean }).iskelet));
    olcumler.push(`${yol}: ${(sure / 1000).toFixed(1)} sn${iskelet ? " (iskelet göründü)" : ""}`);
    expect(sure, yol).toBeLessThan(20_000);
  }
  bilgi.annotations.push({ type: "yavaş bağlantı", description: olcumler.join(", ") });
  console.log(`Yavaş bağlantı ölçümü → ${olcumler.join(", ")}`);
});

test.describe("dış servisler erişilemezken", () => {
  test("Venice anahtarı yokken öneri kapalı görünür, ilan elle açılır", async ({ hesap, oturum }) => {
    const alici = await hesap(["alici"]);
    const a = await oturum(alici, "/gonderi/yeni");
    await a.getByRole("radio", { name: /Üretim talebi/ }).check();
    await expect(a.getByText("Yapay zekâ önerisi şu anda kapalı").first()).toBeVisible();
    // Öneri ucu da isteği kapalı olduğunu söyleyerek reddeder; model çağrılmaz.
    const yanit = await a.request.post("/api/ai/talep", { data: { metin: "500 adet bez çanta" } });
    expect(yanit.status()).toBeGreaterThanOrEqual(400);
    expect(yanit.status()).toBeLessThan(500);
  });

  test.describe(() => {
    test.use({ beklenenHatalar: [/WebSocket|realtime|websocket/i] });

    test("Supabase canlı bağlantısı kurulamazken sohbet uyarır, mesaj yine gönderilir", async ({ hesap, oturum }) => {
      const alici = await hesap(["alici"]);
      const uretici = await hesap(["uretici"], { firma: { ad: "Kopuk Kanal Ltd.", dogrulandi: true } });
      const { anlasmaId } = await anlasmaKur(alici.id, uretici.id);
      const { data: sohbet, error } = await yonetim()
        .from("sohbetler")
        .insert({ anlasma_id: anlasmaId, alici_id: alici.id, saglayici_id: uretici.id })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      const a = await oturum(alici, "/akis");
      await a.routeWebSocket(/realtime/, (ws) => ws.close());
      await a.goto(`/mesajlar/${sohbet.id}`);
      await expect(a.getByText("Canlı bağlantı kurulamadı")).toBeVisible();
      await a.getByPlaceholder("Mesaj yazın").fill("Merhaba, numune için adres paylaşır mısınız? 📦");
      await a.getByRole("button", { name: "Gönder" }).click();
      await expect(a.getByRole("main").getByText("numune için adres paylaşır mısınız")).toBeVisible();
    });
  });
});
