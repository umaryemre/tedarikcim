import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./duzenek";
import { anlasmaKur, girisYap, talepAc, teklifYaz, yonetim, type Hesap } from "./yardimci";

const GENISLIKLER = [360, 768, 1280] as const;

/** Sayfayı açar; taşma, başlık düzeni, yazı boyutu, dokunma alanı ve erişilebilirlik sorunlarını döndürür. */
async function denetle(sayfa: Page, yol: string, genislik: number): Promise<string[]> {
  const yanit = await sayfa.goto(yol);
  expect(yanit?.status(), yol).toBeLessThan(500);
  await expect(sayfa.locator("h1").first(), yol).toBeVisible();
  // İskeletler gidene kadar bekle.
  await expect(sayfa.locator("main .animate-pulse")).toHaveCount(0, { timeout: 15_000 });

  const sorunlar = await sayfa.evaluate((telefon) => {
    const liste: string[] = [];
    const kok = document.documentElement;
    if (kok.scrollWidth > kok.clientWidth) liste.push(`yatay taşma: ${kok.scrollWidth} > ${kok.clientWidth}`);

    const h1ler = document.querySelectorAll("h1");
    if (h1ler.length !== 1) liste.push(`h1 sayısı ${h1ler.length}`);
    let onceki = 0;
    for (const baslik of document.querySelectorAll<HTMLElement>("main h1, main h2, main h3, main h4")) {
      const duzey = Number(baslik.tagName[1]);
      if (onceki && duzey > onceki + 1) liste.push(`başlık düzeyi atlandı: h${onceki} → h${duzey} (${baslik.innerText.slice(0, 30)})`);
      onceki = duzey;
    }

    const ust = document.querySelector("header")?.getBoundingClientRect();
    const h1 = h1ler[0]?.getBoundingClientRect();
    if (ust && h1 && h1.top < ust.bottom - 1) liste.push("üst menü başlığın üstüne biniyor");

    const gorunur = (o: Element) => {
      const k = o.getBoundingClientRect();
      const s = getComputedStyle(o);
      return k.width > 1 && k.height > 1 && s.visibility !== "hidden" && s.opacity !== "0";
    };
    for (const o of document.querySelectorAll<HTMLElement>("body *")) {
      if (!gorunur(o) || o.closest("[aria-hidden=true], svg, nextjs-portal")) continue;
      const kendiMetni = [...o.childNodes].some((d) => d.nodeType === 3 && d.textContent!.trim());
      if (kendiMetni && parseFloat(getComputedStyle(o).fontSize) < 14) {
        liste.push(`küçük yazı (${getComputedStyle(o).fontSize}): ${o.innerText.slice(0, 30)}`);
      }
      const k = o.getBoundingClientRect();
      if (k.right > kok.clientWidth + 1 && !o.closest("[class*=overflow-x-auto], [class*=overflow-x-scroll], nav")) {
        liste.push(`ekran dışına taşan öğe: <${o.tagName.toLowerCase()}> ${o.innerText?.slice(0, 30) ?? ""}`);
      }
    }
    if (telefon) {
      for (const o of document.querySelectorAll<HTMLElement>("main button, main input:not([type=hidden]), main select, header button")) {
        if (!gorunur(o) || o.matches("[type=checkbox], [type=radio], [type=file]")) continue;
        const k = o.getBoundingClientRect();
        if (k.height < 40) liste.push(`küçük dokunma alanı (${Math.round(k.width)}×${Math.round(k.height)}): ${o.innerText || o.getAttribute("aria-label") || o.getAttribute("name")}`);
      }
    }
    return liste;
  }, genislik <= 360);

  const axe = await new AxeBuilder({ page: sayfa })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude("nextjs-portal")
    .analyze();
  for (const ihlal of axe.violations) {
    sorunlar.push(`erişilebilirlik ${ihlal.id}: ${ihlal.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
  }
  return [...new Set(sorunlar)].map((sorun) => `${genislik}px ${yol} → ${sorun}`);
}

async function hepsiniDenetle(sayfa: Page, yollar: string[], genislik: number): Promise<void> {
  await sayfa.setViewportSize({ width: genislik, height: genislik < 768 ? 780 : 900 });
  const sorunlar: string[] = [];
  for (const yol of yollar) sorunlar.push(...(await denetle(sayfa, yol, genislik)));
  expect(sorunlar, "Ekran sorunları").toEqual([]);
}

async function ornekKimlikler() {
  const db = yonetim();
  const [urun, firma, ilan] = await Promise.all([
    db.from("stok_urunleri").select("id").eq("aktif", true).limit(1).single(),
    db.from("firmalar").select("id").eq("dogrulandi", true).limit(1).single(),
    db.from("gonderiler").select("id").eq("gorunurluk", "herkes").eq("durum", "yayinda").limit(1).single(),
  ]);
  return { urunId: urun.data!.id, firmaId: firma.data!.id, ilanId: ilan.data!.id };
}

for (const genislik of GENISLIKLER) {
  test.describe(`${genislik} px`, () => {
    test("ziyaretçi ekranları", async ({ page }) => {
      const { urunId, firmaId, ilanId } = await ornekKimlikler();
      await hepsiniDenetle(
        page,
        ["/", "/giris", "/kayit", "/parola-sifirla", "/onay", "/kullanim-kosullari", "/kvkk", "/akis", "/stok", `/stok/${urunId}`, `/firma/${firmaId}`, `/gonderi/${ilanId}`],
        genislik,
      );
    });

    test.describe(() => {
      test.use({ beklenenHatalar: [/status of 404|istek 404 → GET \S+\/(olmayan-sayfa|gonderi\/0{8})/] });
      test("bulunamayan sayfa", async ({ page }) => {
        await hepsiniDenetle(page, ["/olmayan-sayfa", "/gonderi/00000000-0000-0000-0000-000000000000"], genislik);
      });
    });

    test("alıcı ekranları", async ({ page, hesap }) => {
      const alici = await hesap(["alici"]);
      const uretici = await hesap(["uretici"], { firma: { ad: "Ekran Deneme Tekstil Ltd. Şti.", dogrulandi: true } });
      const { gonderiId, anlasmaId } = await anlasmaKur(alici.id, uretici.id);
      const ikinci = await talepAc(alici.id);
      await teklifYaz(ikinci, uretici.id);
      const { data: sohbet } = await yonetim()
        .from("sohbetler")
        .insert({ anlasma_id: anlasmaId, alici_id: alici.id, saglayici_id: uretici.id })
        .select("id")
        .single();
      await girisYap(page, alici.email);
      await hepsiniDenetle(
        page,
        [
          "/akis", "/akis?liste=benim", "/gonderi/yeni", `/gonderi/${gonderiId}`, `/gonderi/${ikinci}/teklifler`,
          `/gonderi/${ikinci}/duzenle`, "/anlasmalar", `/anlasmalar/${anlasmaId}`, "/mesajlar", `/mesajlar/${sohbet!.id}`,
          "/bildirimler", "/profil", "/uretici-bul", "/uretici-bul?ara=bez%20%C3%A7anta",
          `/firma/${uretici.firmaId}`, `/firma/${uretici.firmaId}/teklif-iste`, `/gonderi/yeni?firma=${uretici.firmaId}`,
        ],
        genislik,
      );
    });

    test("üretici ve toptancı ekranları", async ({ page, hesap }) => {
      const alici = await hesap(["alici"]);
      const firma: Hesap = await hesap(["uretici", "toptanci"], { firma: { ad: "Ekran Deneme Üretim A.Ş.", dogrulandi: true } });
      const { anlasmaId } = await anlasmaKur(alici.id, firma.id);
      const acik = await talepAc(alici.id);
      const teklifId = await teklifYaz(await talepAc(alici.id), firma.id);
      const { data: urun } = await yonetim()
        .from("stok_urunleri")
        .insert({ sahip_id: firma.id, ad: "Pamuklu havlu 50x90", aciklama: "Türk pamuğu, 500 gr/m².", stok_adedi: 1200 })
        .select("id")
        .single();
      await yonetim().from("fiyat_kademeleri").insert({ stok_urunu_id: urun!.id, en_az_adet: 100, birim_fiyat_kurus: 8500 });
      await girisYap(page, firma.email);
      await hepsiniDenetle(
        page,
        [
          "/akis?liste=uygun", "/tekliflerim", `/tekliflerim/${teklifId}/duzenle`, `/gonderi/${acik}/teklifler/yeni`,
          "/dogrulama", "/profil", `/anlasmalar/${anlasmaId}`, `/firma/${firma.firmaId}`,
          "/stok?liste=benim", "/stok/yeni", `/stok/${urun!.id}`, `/stok/${urun!.id}/duzenle`,
        ],
        genislik,
      );
    });

    test("yönetici ekranları", async ({ page, hesap }) => {
      const yonetici = await hesap(["yonetici"]);
      const db = yonetim();
      const [basvuru, kullanici] = await Promise.all([
        db.from("dogrulama_basvurulari").select("id").limit(1).single(),
        db.from("profiller").select("id").limit(1).single(),
      ]);
      await girisYap(page, yonetici.email, "/yonetim");
      await hepsiniDenetle(
        page,
        [
          "/yonetim", "/yonetim/dogrulamalar", `/yonetim/dogrulamalar/${basvuru.data!.id}`, "/yonetim/itirazlar",
          "/yonetim/itirazlar?liste=kararli", "/yonetim/ilanlar", "/yonetim/kullanicilar", `/yonetim/kullanicilar/${kullanici.data!.id}`,
          "/yonetim/islem-kaydi",
        ],
        genislik,
      );
    });
  });
}
