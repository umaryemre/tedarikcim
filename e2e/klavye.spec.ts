import type { Page } from "@playwright/test";
import { expect, test } from "./duzenek";
import { PAROLA, girisYap, talepAc, teklifYaz } from "./yardimci";

/** Odak hedefe gelene kadar Tab'a basar (en çok `sinir` kez). */
async function tablaGit(sayfa: Page, hedef: ReturnType<Page["getByRole"]>, sinir = 60): Promise<void> {
  for (let i = 0; i < sinir; i++) {
    if (await hedef.evaluate((o) => o === document.activeElement).catch(() => false)) return;
    await sayfa.keyboard.press("Tab");
  }
  throw new Error("Odak hedefe ulaşmadı");
}

test("yalnızca klavyeyle giriş, teklif karşılaştırma ve kabul", async ({ page, hesap }) => {
  const alici = await hesap(["alici"]);
  const uretici = await hesap(["uretici"], { firma: { ad: "Klavye Deneme Ltd.", dogrulandi: true } });
  const gonderiId = await talepAc(alici.id);
  await teklifYaz(gonderiId, uretici.id);

  await page.goto(`/giris?donus=${encodeURIComponent(`/gonderi/${gonderiId}/teklifler`)}`);
  // İlk Tab'lar içeriğe atlama ya da menüden geçer; e-posta alanına klavyeyle ulaşılır.
  await tablaGit(page, page.getByLabel("E-posta"));
  await page.keyboard.type(alici.email);
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Parola", { exact: true })).toBeFocused();
  await page.keyboard.type(PAROLA);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/teklifler/);

  const kabul = page.getByRole("table").getByRole("button", { name: /Kabul et/ });
  await tablaGit(page, kabul);
  // Odak çerçevesi görünür olmalı.
  const cerceve = await kabul.evaluate((o) => {
    const s = getComputedStyle(o);
    return s.outlineStyle !== "none" || s.boxShadow !== "none";
  });
  expect(cerceve, "odak çerçevesi görünür").toBe(true);
  await page.keyboard.press("Enter");
  const pencere = page.getByRole("alertdialog");
  await expect(pencere).toBeVisible();
  // Escape pencereyi kapatır, odak düğmeye döner.
  await page.keyboard.press("Escape");
  await expect(pencere).toBeHidden();
  await expect(kabul).toBeFocused();
  await page.keyboard.press("Enter");
  await tablaGit(page, pencere.getByRole("button", { name: "Evet, kabul et" }), 10);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/anlasmalar\//);
});

test("seçenek grupları ok tuşlarıyla değişir", async ({ page, hesap }) => {
  const uretici = await hesap(["uretici"], { firma: { ad: "Yıldız Klavye A.Ş.", dogrulandi: true } });
  await girisYap(page, uretici.email, "/profil");
  // Kapora oranı seçenek grubu: ok tuşuyla değişir.
  const grup = page.getByRole("radio", { name: "%30" });
  await grup.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "%30" })).not.toBeChecked();
});

test("telefonda menü etkin sayfayı görünür alana getirir", async ({ page, hesap }) => {
  const kisi = await hesap(["alici", "uretici", "toptanci"], { firma: { ad: "Uzun Menü A.Ş." } });
  await page.setViewportSize({ width: 360, height: 780 });
  await girisYap(page, kisi.email, "/profil");
  const etkin = page.getByRole("navigation", { name: "Ana menü" }).locator("[aria-current=page]");
  await expect(etkin).toHaveText("Profil");
  await expect(etkin).toBeInViewport({ ratio: 0.95 });
});
