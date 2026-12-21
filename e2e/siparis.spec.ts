import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, test } from "./duzenek";
import { ORNEK_PDF, adimAt, talepAc, teklifYaz } from "./yardimci";

/** Sıradaki adım cümlesi: kimde olduğunu söyler. */
async function siraBekle(sayfa: Page, metin: RegExp): Promise<void> {
  await sayfa.reload();
  await expect(sayfa.getByRole("main")).toContainText(metin);
}

test("anlaşma → kapora → numune → üretim → teslim → puanlama", async ({ hesap, oturum }) => {
  const ek = randomUUID().slice(0, 8);
  const alici = await hesap(["alici"], { ad: "Gülşen Çağlar" });
  const uretici = await hesap(["uretici"], { firma: { ad: `Ege Örgü Tekstil ${ek}`, dogrulandi: true } });
  const gonderiId = await talepAc(alici.id, { adet: 300 });
  await teklifYaz(gonderiId, uretici.id, { numune: true, numune_ucreti_kurus: 0, birim_fiyat_kurus: 5000 });

  // Alıcı teklifi kabul eder.
  const a = await oturum(alici, `/gonderi/${gonderiId}/teklifler`);
  await a.getByRole("button", { name: /Kabul et\s*:/ }).first().click();
  await a.getByRole("button", { name: "Evet, kabul et" }).click();
  await expect(a).toHaveURL(/\/anlasmalar\/[0-9a-f-]{36}/);
  const anlasmaYolu = new URL(a.url()).pathname;
  const adimlar = a.getByRole("list", { name: "Sipariş adımları" });
  await expect(adimlar).toBeVisible();

  // Kapora: alıcı dekontla bildirir.
  await a.getByLabel(/Dekont/).setInputFiles(ORNEK_PDF);
  await a.getByRole("button", { name: "Kaporayı gönderdim" }).click();
  await expect(a.getByRole("main")).toContainText(/Sıra üreticide/);

  // Üretici kaporayı onaylar, numuneyi gönderir.
  const u = await oturum(uretici, anlasmaYolu);
  await expect(u.getByRole("main")).toContainText(/Sıra sizde/);
  await adimAt(u, "Kaporayı aldım", "Evet, aldım");
  await adimAt(u, "Numuneyi gönderdim", "Evet, gönderdim");

  // Alıcı numuneyi onaylar.
  await siraBekle(a, /Sıra sizde: numuneyi inceleyip/);
  await adimAt(a, "Numuneyi onayla", "Evet, onayla");

  // Üretici üretime başlar ve teslim eder.
  await siraBekle(u, /Sıra sizde: üretime başladığınızda/);
  await adimAt(u, "Üretime başladım", "Evet, başladım");
  await adimAt(u, "Teslim ettim", "Evet, teslim ettim");

  // Alıcı teslimi onaylar; anlaşma tamamlanır.
  await siraBekle(a, /Sıra sizde: ürünleri kontrol edip/);
  await adimAt(a, "Teslimi onayla", "Evet, onayla");
  await expect(a.getByRole("main").getByText("Tamamlandı").first()).toBeVisible();

  // İki taraf da puan verir.
  for (const [sayfa, olcutler] of [
    [a, ["Kalite", "Zamanında teslim", "İletişim"]],
    [u, ["Ödeme", "İletişim"]],
  ] as const) {
    await sayfa.goto(anlasmaYolu);
    for (const olcut of olcutler) {
      await sayfa.getByRole("radiogroup", { name: olcut, exact: true }).getByRole("radio", { name: "5 yıldız" }).check({ force: true });
    }
    await sayfa.getByLabel(/Yorum/).fill("Zamanında ve özenli çalıştı, teşekkürler 👍 Çok memnun kaldık.");
    await sayfa.getByRole("button", { name: "Puanı gönder" }).click();
    await sayfa.getByRole("alertdialog").getByRole("button", { name: "Evet, gönder" }).click();
    await expect(sayfa.getByRole("main").getByRole("status")).toBeVisible();
  }

  // İki taraf puanlayınca puan firma sayfasında görünür.
  await a.goto(`/firma/${uretici.firmaId}`);
  await expect(a.getByRole("main")).toContainText("Zamanında ve özenli çalıştı");
});
