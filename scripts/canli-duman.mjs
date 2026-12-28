// Canlı adresin HTTP düzeyindeki duman testi: oturum açmadan, yalnızca okuyarak denetler.
//
//   npm run canli:duman -- https://alan.adi            # canlı adres
//   npm run canli:duman -- http://localhost:3000 --yerel  # https ve www denetimi atlanır
//
// Denetimler: https ve sertifika (geçersiz sertifikada istek hata verir), http → https ve
// www → tek adres yönlendirmesi, güvenlik başlıkları, açık sayfalar, robots.txt ve site
// haritasının canlı adresi göstermesi, paylaşım görseli, yazı tipi dosyası, Türkçe 404,
// KVKK iletişim adresi, örnek veri uyarısı. Biri başarısızsa çıkış kodu 1'dir.
// Oturum isteyen akışlar ayrı: `npm run test:canli` (docs/YAYIN.md).
import { pathToFileURL } from "node:url";

export const ACIK_YOLLAR = ["/", "/akis", "/stok", "/giris", "/kayit", "/kullanim-kosullari", "/kvkk"];

/**
 * @typedef {{ status: number, headers: Headers, text: () => Promise<string> }} DumanYaniti
 * @typedef {(url: string, secenek?: RequestInit) => Promise<DumanYaniti>} Getir
 */

/**
 * Bütün denetimleri çalıştırır. `getir` fetch gibi çalışır (testte taklit edilir);
 * yönlendirmeler izlenmez, her biri ayrı denetlenir.
 * @param {string} adres
 * @param {{ yerel?: boolean, getir?: Getir }} [secenekler]
 */
export async function dumanDenetle(adres, { yerel = false, getir = fetch } = {}) {
  const sonuclar = [];
  const kayit = (durum, ad, ayrinti = "") => sonuclar.push({ durum, ad, ayrinti });
  const taban = new URL(adres);
  const koken = taban.origin;
  const iste = async (url, secenek = {}) => {
    try {
      return await getir(url, { redirect: "manual", ...secenek });
    } catch (hata) {
      return { hata: hata?.cause?.code ?? hata?.message ?? String(hata) };
    }
  };

  // 1. Ana sayfa, https ve başlıklar
  const ana = await iste(`${koken}/`);
  if (ana.hata) {
    kayit("hata", "Ana sayfa açılıyor", `istek başarısız: ${ana.hata}`);
    return sonuclar;
  }
  const html = await ana.text();
  kayit(ana.status === 200 ? "gecti" : "hata", "Ana sayfa açılıyor", `HTTP ${ana.status}`);
  kayit(/<html[^>]*lang="tr"/.test(html) ? "gecti" : "hata", "Sayfa dili Türkçe (lang=\"tr\")");
  if (!yerel) {
    kayit(taban.protocol === "https:" ? "gecti" : "hata", "Adres https ile açılıyor (sertifika geçerli)");
    kayit(ana.headers.get("strict-transport-security") ? "gecti" : "uyari", "HSTS başlığı var");
  }
  kayit(ana.headers.get("content-security-policy") ? "gecti" : "hata", "Content-Security-Policy başlığı var");
  kayit(ana.headers.get("x-powered-by") ? "hata" : "gecti", "X-Powered-By başlığı yok");
  kayit(html.includes("Tanıtım sürümü") ? "gecti" : "uyari", "Örnek veri uyarısı görünüyor", "NEXT_PUBLIC_ORNEK_VERI=1");

  // 2. Tek adres: http → https, www → çıplak alan adı (ya da tersi)
  if (!yerel) {
    const http = await iste(`http://${taban.host}/`);
    const hedef = http.headers?.get("location") ?? "";
    kayit(
      [301, 307, 308].includes(http.status) && hedef.startsWith(`https://${taban.host}`) ? "gecti" : "hata",
      "http adresi https'e yönleniyor",
      http.hata ?? `HTTP ${http.status} → ${hedef || "yok"}`,
    );
    // Ücretsiz vercel.app alt adresinin www ikizi yoktur.
    if (!taban.host.endsWith(".vercel.app")) {
      const ikiz = taban.host.startsWith("www.") ? taban.host.slice(4) : `www.${taban.host}`;
      const www = await iste(`https://${ikiz}/`);
      const wwwHedef = www.headers?.get("location") ?? "";
      kayit(
        [301, 307, 308].includes(www.status) && wwwHedef.startsWith(koken) ? "gecti" : "hata",
        `${ikiz} tek adrese yönleniyor`,
        www.hata ?? `HTTP ${www.status} → ${wwwHedef || "yok"}`,
      );
    }
  }

  // 3. Açık sayfalar
  for (const yol of ACIK_YOLLAR.slice(1)) {
    const yanit = await iste(`${koken}${yol}`);
    kayit(yanit.status === 200 ? "gecti" : "hata", `${yol} açılıyor`, yanit.hata ?? `HTTP ${yanit.status}`);
  }

  // 4. robots.txt ve site haritası canlı adresi göstermeli
  const robots = await iste(`${koken}/robots.txt`);
  const robotsMetni = robots.status === 200 ? await robots.text() : "";
  kayit(robotsMetni.includes(`${koken}/sitemap.xml`) ? "gecti" : "hata", "robots.txt site haritasını bu adresle gösteriyor", "NEXT_PUBLIC_SITE_URL");
  const harita = await iste(`${koken}/sitemap.xml`);
  const haritaMetni = harita.status === 200 ? await harita.text() : "";
  kayit(haritaMetni.includes(`<loc>${koken}`) ? "gecti" : "hata", "Site haritası bu adresi gösteriyor");

  // 5. Paylaşım görseli ve yazı tipi
  const ogGorsel = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
  if (ogGorsel) {
    const gorsel = await iste(ogGorsel.replaceAll("&amp;", "&"));
    const tur = gorsel.headers?.get("content-type") ?? "";
    kayit(
      gorsel.status === 200 && tur.startsWith("image/") && ogGorsel.startsWith(koken) ? "gecti" : "hata",
      "Paylaşım görseli bu adresten yükleniyor",
      gorsel.hata ?? `HTTP ${gorsel.status} ${tur} ${ogGorsel}`,
    );
  } else {
    kayit("hata", "Paylaşım görseli bu adresten yükleniyor", "og:image yok");
  }
  // Next.js yazı tipini Link başlığıyla ve sayfa içinde önceden yükletir.
  const yaziTipi = /\/_next\/static\/(?:immutable\/)?media\/[^"'\\\s>;]+\.woff2/.exec(`${ana.headers.get("link") ?? ""} ${html}`)?.[0];
  if (yaziTipi) {
    const dosya = await iste(new URL(yaziTipi, koken).href);
    kayit(dosya.status === 200 ? "gecti" : "hata", "Yazı tipi dosyası yükleniyor", dosya.hata ?? `HTTP ${dosya.status}`);
  } else {
    kayit("hata", "Yazı tipi dosyası yükleniyor", "sayfada .woff2 bağlantısı yok");
  }

  // 6. Türkçe 404
  const yok = await iste(`${koken}/olmayan-sayfa-duman-testi`);
  const yokMetni = yok.status === 404 ? await yok.text() : "";
  kayit(yok.status === 404 && yokMetni.includes("Sayfa bulunamadı") ? "gecti" : "hata", "Olmayan adres Türkçe 404 veriyor", yok.hata ?? `HTTP ${yok.status}`);

  // 7. KVKK iletişim adresi
  const kvkk = await iste(`${koken}/kvkk`);
  const kvkkMetni = kvkk.status === 200 ? await kvkk.text() : "";
  kayit(/mailto:[^"]+@/.test(kvkkMetni) ? "gecti" : yerel ? "uyari" : "hata", "KVKK sayfasında başvuru adresi var", "NEXT_PUBLIC_ILETISIM_EPOSTA");

  return sonuclar;
}

const ISARET = { gecti: "✓", uyari: "!", hata: "✗" };

export function dumanRaporu(sonuclar) {
  const satirlar = sonuclar.map(({ durum, ad, ayrinti }) => `  ${ISARET[durum]} ${ad}${ayrinti ? ` (${ayrinti})` : ""}`);
  const hata = sonuclar.filter(({ durum }) => durum === "hata").length;
  const uyari = sonuclar.filter(({ durum }) => durum === "uyari").length;
  return [...satirlar, "", `${sonuclar.length} denetim: ${hata} hata, ${uyari} uyarı.`].join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const adres = process.argv.slice(2).find((arg) => !arg.startsWith("--"));
  if (!adres) {
    console.error("Kullanım: npm run canli:duman -- https://alan.adi [--yerel]");
    process.exit(2);
  }
  const sonuclar = await dumanDenetle(adres, { yerel: process.argv.includes("--yerel") });
  console.log(`Duman testi: ${adres}\n${dumanRaporu(sonuclar)}`);
  process.exit(sonuclar.some(({ durum }) => durum === "hata") ? 1 : 0);
}
