import { expect, test } from "./duzenek";
import { anlasmaKur, girisYap, talepAc, teklifYaz } from "./yardimci";

test.describe("yetkisiz erişim", () => {
  test("ziyaretçi oturum isteyen sayfalardan girişe gönderilir", async ({ page }) => {
    for (const yol of ["/profil", "/anlasmalar", "/mesajlar", "/tekliflerim", "/yonetim"]) {
      await page.goto(yol);
      await expect(page, yol).toHaveURL(/\/giris/);
    }
  });

  test("yönetici olmayan yönetim sayfalarını ve kararlarını göremez", async ({ page, hesap }) => {
    const uretici = await hesap(["uretici"], { firma: { ad: "Yetkisiz Deneme A.Ş." } });
    await girisYap(page, uretici.email);
    for (const yol of ["/yonetim", "/yonetim/dogrulamalar", "/yonetim/itirazlar", "/yonetim/kullanicilar", "/yonetim/islem-kaydi"]) {
      await page.goto(yol);
      await expect(page.getByText("Bu sayfa yalnızca yöneticiler içindir"), yol).toBeVisible();
      await expect(page.getByRole("table")).toHaveCount(0);
    }
  });

  test("taraf olmayan başkasının anlaşmasını, tekliflerini ve dekontunu açamaz", async ({ page, hesap }) => {
    const alici = await hesap(["alici"]);
    const uretici = await hesap(["uretici"], { firma: { ad: "Gizli Taraf Ltd.", dogrulandi: true } });
    const yabanci = await hesap(["alici", "uretici"], { firma: { ad: "Meraklı Rakip A.Ş.", dogrulandi: true } });
    const { gonderiId, teklifId, anlasmaId } = await anlasmaKur(alici.id, uretici.id);
    const ikinciTalep = await talepAc(alici.id);
    const bekleyen = await teklifYaz(ikinciTalep, uretici.id, { birim_fiyat_kurus: 3900 });

    await girisYap(page, yabanci.email);
    await page.goto(`/anlasmalar/${anlasmaId}`);
    await expect(page.getByRole("heading", { name: "Anlaşma bulunamadı" })).toBeVisible();

    for (const id of [gonderiId, ikinciTalep]) {
      await page.goto(`/gonderi/${id}/teklifler`);
      await expect(page.getByRole("main")).not.toContainText("Gizli Taraf");
      await expect(page.getByRole("button", { name: /Kabul et/ })).toHaveCount(0);
    }

    for (const id of [teklifId, bekleyen]) {
      await page.goto(`/tekliflerim/${id}/duzenle`);
      await expect(page.getByLabel("Birim fiyat (₺)")).toHaveCount(0);
    }

    const yanit = await page.request.get(`/anlasmalar/${anlasmaId}/dekont/00000000-0000-0000-0000-000000000000`, {
      maxRedirects: 0,
    });
    expect(yanit.status()).toBeGreaterThanOrEqual(400);
  });
});
