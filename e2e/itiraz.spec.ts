import { randomUUID } from "node:crypto";
import { expect, test } from "./duzenek";
import { talepAc, teklifYaz } from "./yardimci";

test("itiraz → karşı tarafın yanıtı → yönetici kararı", async ({ hesap, oturum }) => {
  const ek = randomUUID().slice(0, 8);
  const alici = await hesap(["alici"]);
  const uretici = await hesap(["uretici"], { firma: { ad: `Marmara Plastik ${ek}`, dogrulandi: true } });
  const yonetici = await hesap(["yonetici"]);
  const gonderiId = await talepAc(alici.id, { baslik: `Kapaklı saklama kabı ${ek}`, adet: 2000 });
  await teklifYaz(gonderiId, uretici.id, { birim_fiyat_kurus: 1850 });

  // Anlaşma ve kapora bildirimi.
  const a = await oturum(alici, `/gonderi/${gonderiId}/teklifler`);
  await a.getByRole("button", { name: /Kabul et\s*:/ }).first().click();
  await a.getByRole("button", { name: "Evet, kabul et" }).click();
  await expect(a).toHaveURL(/\/anlasmalar\/[0-9a-f-]{36}/);
  const anlasmaYolu = new URL(a.url()).pathname;
  await a.getByRole("button", { name: "Kaporayı gönderdim" }).click();
  await expect(a.getByRole("main")).toContainText(/Sıra üreticide/);

  // Alıcı itiraz açar: önce boş gönderip Türkçe alan hatasını görür.
  await a.getByRole("button", { name: "İtiraz aç" }).click();
  const pencere = a.getByRole("alertdialog");
  await pencere.getByRole("button", { name: "İtirazı aç" }).click();
  await expect(pencere.getByLabel("İtiraz nedeni")).toHaveAttribute("aria-invalid", "true");
  await expect(pencere.getByLabel("İtiraz nedeni")).toBeFocused();
  await pencere.getByLabel("İtiraz nedeni").selectOption({ label: "Kapora anlaşmazlığı" });
  await pencere.getByRole("textbox").first().fill(
    "Kaporayı 21 Aralık'ta gönderdim, dekont ektedir. Üretici üç gündür yanıt vermiyor.",
  );
  await pencere.getByRole("button", { name: "İtirazı aç" }).click();
  await expect(a.getByRole("main")).toContainText(/İtiraz/);

  // Üretici yanıtlar.
  const u = await oturum(uretici, anlasmaYolu);
  await u.getByLabel("Yanıtınız").fill("Kapora hesabımıza 23 Aralık'ta geçti, onaylıyoruz; gecikme bankadan kaynaklı.");
  await u.getByRole("button", { name: "Yanıtı gönder" }).click();
  await u.getByRole("alertdialog").getByRole("button", { name: "Evet, gönder" }).click();
  await expect(u.getByRole("main").getByRole("status")).toBeVisible();

  // Yönetici itirazı listeden açar ve siparişin sürmesine karar verir.
  const y = await oturum(yonetici, "/yonetim/itirazlar");
  await y.getByRole("link", { name: new RegExp(`Kapaklı saklama kabı ${ek}`) }).first().click();
  await expect(y.getByRole("main")).toContainText("bankadan kaynaklı");
  await y.getByRole("radio", { name: /Siparişi sürdür/ }).check();
  await y.getByLabel("Kararın gerekçesi").fill("Kaporanın ulaştığı iki tarafça doğrulandı; sipariş kaldığı yerden sürer.");
  await y.getByRole("button", { name: "Kararı ver" }).click();
  await y.getByRole("alertdialog").getByRole("button", { name: "Evet, kararı ver" }).click();
  await expect(y.getByRole("main").getByRole("status")).toBeVisible();

  // Sipariş itirazdan önceki adıma döner: sıra yine üreticide.
  await a.reload();
  await expect(a.getByRole("main")).toContainText(/Sıra üreticide/);
  await expect(a.getByRole("main")).toContainText("Kaporanın ulaştığı iki tarafça doğrulandı");
});
