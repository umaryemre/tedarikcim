import { randomUUID } from "node:crypto";
import { expect, test } from "./duzenek";

test("firma sayfası → teklif iste → bildirim → teklif verme sayfası", async ({ hesap, oturum }) => {
  const ek = randomUUID().slice(0, 8);
  const alici = await hesap(["alici"]);
  const uretici = await hesap(["uretici"], { firma: { ad: `Ulaşma Çanta ${ek}`, dogrulandi: true } });
  const diger = await hesap(["uretici"], { firma: { ad: `İkinci Çanta ${ek}`, dogrulandi: true } });
  const baslik = `Kumaş çanta ${ek}`;

  // Açık talebi olmayan alıcı doğrudan forma gider; yalnızca üretim talebi sunulur.
  const sayfa = await oturum(alici, `/firma/${uretici.firmaId}`);
  await sayfa.getByRole("link", { name: "Teklif iste" }).click();
  await expect(sayfa.getByRole("main")).toContainText(`${uretici.firmaAdi} firmasından teklif isteyeceksiniz`);
  await expect(sayfa.getByRole("radio", { name: /Toptan alım/ })).toHaveCount(0);
  await sayfa.getByLabel("Başlık").fill(baslik);
  await sayfa.getByLabel("Açıklama").fill("35x40 cm ham bez, tek renk logo baskısı, uzun sap.");
  await sayfa.getByLabel("Kategori").selectOption({ label: "Tekstil ve Konfeksiyon" });
  await sayfa.getByLabel("Adet").fill("1000");
  await sayfa.getByLabel("Şehir").selectOption("İstanbul");
  await sayfa.getByRole("button", { name: "İlanı yayınla" }).click();
  await expect(sayfa.getByRole("main").getByRole("status").first()).toContainText("firmadan teklif istendi");

  // Aynı talep için ikinci firmadan yeni ilan açmadan istenir.
  await sayfa.goto(`/firma/${diger.firmaId}`);
  await sayfa.getByRole("link", { name: "Teklif iste" }).click();
  await sayfa.getByRole("button", { name: new RegExp(`Bu talep için iste\\s*: ${baslik}`) }).click();
  await expect(sayfa.getByText("Teklif istendi")).toBeVisible();

  const firmaSayfasi = await oturum(uretici, "/bildirimler");
  await expect(firmaSayfasi.getByRole("main")).toContainText("Sizden teklif isteniyor");
  await firmaSayfasi.getByRole("main").getByRole("button", { name: new RegExp(baslik) }).click();
  await expect(firmaSayfasi.getByRole("link", { name: "Teklif ver" })).toBeVisible();
});

test("firma sayfası → mesaj gönder → firma yanıtlar", async ({ hesap, oturum }) => {
  const ek = randomUUID().slice(0, 8);
  const alici = await hesap(["alici"], { ad: "Ayşe Alıcı" });
  const uretici = await hesap(["uretici"], { firma: { ad: `Mesaj Çanta ${ek}`, dogrulandi: true } });

  const sayfa = await oturum(alici, `/firma/${uretici.firmaId}`);
  await sayfa.getByRole("button", { name: "Mesaj gönder" }).click();
  await expect(sayfa.getByRole("heading", { level: 1, name: uretici.firmaAdi! })).toBeVisible();
  await sayfa.getByLabel("Mesajınız").fill("Merhaba, kumaş çanta üretiyor musunuz?");
  await sayfa.getByRole("button", { name: "Gönder", exact: true }).click();
  await expect(sayfa.getByRole("log")).toContainText("kumaş çanta üretiyor musunuz");

  const firmaSayfasi = await oturum(uretici, "/mesajlar");
  await firmaSayfasi.getByRole("link", { name: /Ayşe Alıcı/ }).click();
  await firmaSayfasi.getByLabel("Mesajınız").fill("Evet, en az 500 adet.");
  await firmaSayfasi.getByRole("button", { name: "Gönder", exact: true }).click();
  await expect(sayfa.getByRole("log")).toContainText("Evet, en az 500 adet.");
});
