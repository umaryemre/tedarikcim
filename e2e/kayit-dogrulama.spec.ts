import { randomUUID } from "node:crypto";
import { expect, test } from "./duzenek";
import { ORNEK_PDF, PAROLA, sonEposta, vergiNo, yeniEposta, yonetim } from "./yardimci";

test("kayıt → e-posta onayı → doğrulama başvurusu → yönetici onayı", async ({ page, hesap, oturum }) => {
  const email = yeniEposta("kayit");
  const firmaAdi = `Deneme Tekstil ${randomUUID().slice(0, 8)} Ltd. Şti.`;
  const yonetici = await hesap(["yonetici"]);

  try {
    // 1. Kayıt: üretici olarak.
    await page.goto("/kayit");
    await page.getByRole("checkbox", { name: /Üretici/ }).check();
    await page.getByLabel("Ad soyad").fill("Şükrü Öztürk");
    await page.getByLabel("E-posta").fill(email);
    await page.getByLabel("Parola").fill(PAROLA);
    await page.getByRole("button", { name: "Kayıt ol" }).click();
    await expect(page.getByRole("main").getByRole("status")).toBeVisible();

    // Onaysız hesap giriş yapamaz.
    await page.goto("/giris");
    await page.getByLabel("E-posta").fill(email);
    await page.getByLabel("Parola", { exact: true }).fill(PAROLA);
    await page.getByRole("button", { name: "Giriş yap" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("henüz onaylanmamış");

    // 2. E-postadaki bağlantıyla onay.
    const govde = await sonEposta(email);
    const token = /token_hash=([^&"]+)/.exec(govde)?.[1];
    expect(token, "onay e-postasında bağlantı bulunmalı").toBeTruthy();
    await page.goto(`/onay?token_hash=${token}&type=email`);
    await page.getByRole("button", { name: "E-postamı onayla" }).click();
    await expect(page).toHaveURL(/\/profil/);

    // 3. Firma bilgisi ve doğrulama başvurusu.
    await page.getByLabel("Firma adı").fill(firmaAdi);
    await page.getByLabel("Şehir").selectOption("Bursa");
    await page.getByRole("button", { name: "Firmayı kaydet" }).click();
    await expect(page.getByRole("main").getByRole("status").filter({ hasText: /kaydedildi/i })).toBeVisible();

    await page.goto("/dogrulama");
    await page.getByLabel("Vergi numarası").fill(vergiNo());
    await page.getByLabel("Vergi dairesi").fill("Nilüfer");
    await page.getByLabel("Vergi levhası").setInputFiles(ORNEK_PDF);
    await page.getByRole("button", { name: "Başvuruyu gönder" }).click();
    await expect(page.getByText("Sıra yöneticide")).toBeVisible();

    // 4. Yönetici başvuruyu açar, levhayı görür ve onaylar.
    const yoneticiSayfasi = await oturum(yonetici, "/yonetim/dogrulamalar");
    await yoneticiSayfasi.getByRole("link", { name: firmaAdi }).click();
    await yoneticiSayfasi.getByRole("button", { name: "Onayla" }).click();
    await yoneticiSayfasi.getByRole("button", { name: "Evet, onayla" }).click();
    await expect(yoneticiSayfasi.getByText(/onaylandı/i).first()).toBeVisible();

    // 5. Başvuran rozetini görür.
    await page.reload();
    await expect(page.getByText("Doğrulanmış").first()).toBeVisible();
  } finally {
    // Arayüzden açılan hesap da silinir.
    const { data } = await yonetim().auth.admin.listUsers({ perPage: 1000 });
    const acilan = data.users.find((kullanici) => kullanici.email === email);
    if (acilan) await yonetim().auth.admin.deleteUser(acilan.id);
  }
});

