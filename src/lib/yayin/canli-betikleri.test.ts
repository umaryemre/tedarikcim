import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { baglantilariBul, yerelBaglantilariDenetle } from "../../../scripts/baglanti-denetle.mjs";
import { dumanDenetle, dumanRaporu } from "../../../scripts/canli-duman.mjs";
import { ORNEK_EKI, YEREL_PAROLA, canliOrnekVerisi } from "../../../scripts/canli-ornek-veri.mjs";

const KOK = join(__dirname, "..", "..", "..");

describe("canli-ornek-veri", () => {
  const seed = readFileSync(join(KOK, "supabase", "seed.sql"), "utf8");
  const sql = canliOrnekVerisi(seed);

  it("deneme yöneticisini açmaz", () => {
    expect(seed).toContain("values (v_yonetici, 'yonetici')");
    expect(sql).not.toContain("values (v_yonetici, 'yonetici')");
    expect(sql).not.toMatch(/then v_yonetici end/);
    expect(sql).toContain("for i in 1..80 loop");
    expect(sql).not.toContain("demo.yonetici");
  });

  it("parolayı dosyaya yazmaz; psql değişkeninden alır ve zayıf parolayı reddeder", () => {
    expect(sql).toContain("set_config('tedarikcim.ornek_parola', :'ornek_parola', false)");
    expect(sql).toContain("current_setting('tedarikcim.ornek_parola', true)");
    // Yerel parola yalnızca "bu olamaz" denetiminde geçer.
    expect(sql.split(YEREL_PAROLA)).toHaveLength(2);
    expect(sql).toMatch(/length\(c_parola\) < 12 or c_parola = 'Deneme1234!' then\s+raise exception/);
  });

  it("firma adlarını örnek diye işaretler", () => {
    expect(sql).toContain(`set ad = ad || '${ORNEK_EKI}'`);
  });

  it("seed beklenen biçimde değilse sessizce yanlış dosya üretmez", () => {
    expect(() => canliOrnekVerisi(seed.replace("for i in 1..81 loop", "for i in 1..82 loop"))).toThrow(/tam bir kez/);
    expect(() => canliOrnekVerisi("select 1;")).toThrow(/tam bir kez/);
  });
});

type Yanit = { status: number; govde?: string; basliklar?: Record<string, string> };

/** Taklit sunucu: adres → yanıt. Listede olmayan adres bağlantı hatası verir. */
function sahteGetir(tablo: Record<string, Yanit>) {
  return async (url: string) => {
    const yanit = tablo[url];
    if (!yanit) throw Object.assign(new Error("fetch failed"), { cause: { code: "ENOTFOUND" } });
    return {
      status: yanit.status,
      headers: new Headers(yanit.basliklar ?? {}),
      text: async () => yanit.govde ?? "",
    };
  };
}

const A = "https://tedarikcim.example";
const ANA = `<html lang="tr"><head><meta property="og:image" content="${A}/opengraph-image?abc"/>
<link rel="preload" href="/_next/static/media/geist.woff2" as="font"/></head><body>Tanıtım sürümü: örnek veri</body></html>`;
const BASLIKLAR = { "content-security-policy": "default-src 'self'", "strict-transport-security": "max-age=63072000" };

function saglamSite(): Record<string, Yanit> {
  return {
    [`${A}/`]: { status: 200, govde: ANA, basliklar: BASLIKLAR },
    "http://tedarikcim.example/": { status: 308, basliklar: { location: `${A}/` } },
    "https://www.tedarikcim.example/": { status: 308, basliklar: { location: `${A}/` } },
    ...Object.fromEntries(
      ["/akis", "/stok", "/giris", "/kayit", "/kullanim-kosullari"].map((yol) => [`${A}${yol}`, { status: 200 }]),
    ),
    [`${A}/kvkk`]: { status: 200, govde: '<a href="mailto:kvkk@tedarikcim.example">' },
    [`${A}/robots.txt`]: { status: 200, govde: `Sitemap: ${A}/sitemap.xml` },
    [`${A}/sitemap.xml`]: { status: 200, govde: `<loc>${A}/</loc>` },
    [`${A}/opengraph-image?abc`]: { status: 200, basliklar: { "content-type": "image/png" } },
    [`${A}/_next/static/media/geist.woff2`]: { status: 200 },
    [`${A}/olmayan-sayfa-duman-testi`]: { status: 404, govde: "<h1>Sayfa bulunamadı</h1>" },
  };
}

describe("canli-duman", () => {
  it("sağlam sitede bütün denetimler geçer", async () => {
    const sonuclar = await dumanDenetle(A, { getir: sahteGetir(saglamSite()) });
    expect(sonuclar.filter(({ durum }) => durum !== "gecti")).toEqual([]);
    expect(sonuclar.length).toBeGreaterThanOrEqual(20);
    expect(dumanRaporu(sonuclar)).toMatch(/0 hata, 0 uyarı/);
  });

  it("eksik yönlendirmeyi, güvenlik başlığını ve yanlış site adresini yakalar", async () => {
    const site = saglamSite();
    site[`${A}/`] = { status: 200, govde: ANA, basliklar: { "x-powered-by": "Next.js" } };
    delete site["https://www.tedarikcim.example/"];
    site["http://tedarikcim.example/"] = { status: 200 };
    site[`${A}/robots.txt`] = { status: 200, govde: "Sitemap: http://localhost:3000/sitemap.xml" };
    const sonuclar = await dumanDenetle(A, { getir: sahteGetir(site) });
    const hatalar = sonuclar.filter(({ durum }) => durum === "hata").map(({ ad }) => ad);
    expect(hatalar).toEqual([
      "Content-Security-Policy başlığı var",
      "X-Powered-By başlığı yok",
      "http adresi https'e yönleniyor",
      "www.tedarikcim.example tek adrese yönleniyor",
      "robots.txt site haritasını bu adresle gösteriyor",
    ]);
  });

  it("site açılmazsa tek hatayla durur", async () => {
    const sonuclar = await dumanDenetle(A, { getir: sahteGetir({}) });
    expect(sonuclar).toEqual([{ durum: "hata", ad: "Ana sayfa açılıyor", ayrinti: "istek başarısız: ENOTFOUND" }]);
  });

  it("yerel kipte https ve www denetimi yapmaz", async () => {
    const yerel = "http://localhost:3000";
    const site = Object.fromEntries(
      Object.entries(saglamSite()).map(([url, yanit]) => [url.replace(A, yerel), yanit]),
    );
    site[`${yerel}/`] = { status: 200, govde: ANA.replaceAll(A, yerel), basliklar: BASLIKLAR };
    site[`${yerel}/robots.txt`] = { status: 200, govde: `Sitemap: ${yerel}/sitemap.xml` };
    site[`${yerel}/sitemap.xml`] = { status: 200, govde: `<loc>${yerel}/</loc>` };
    site[`${yerel}/opengraph-image?abc`] = { status: 200, basliklar: { "content-type": "image/png" } };
    const sonuclar = await dumanDenetle(yerel, { yerel: true, getir: sahteGetir(site) });
    expect(sonuclar.map(({ ad }) => ad)).not.toContain("Adres https ile açılıyor (sertifika geçerli)");
    expect(sonuclar.filter(({ durum }) => durum === "hata")).toEqual([]);
  });
});

describe("baglanti-denetle", () => {
  it("Markdown ve çıplak bağlantıları bulur, kod bloklarını atlar", () => {
    const metin = "Bkz. [yayın](docs/YAYIN.md#geri) ve https://github.com/x/y.\n```\n[yok](yok.md)\n```\n`[da](da.md)`";
    expect(baglantilariBul(metin)).toEqual(["docs/YAYIN.md#geri", "https://github.com/x/y"]);
  });

  it("depo içinde olmayan dosyayı bildirir", () => {
    const dosya = join(KOK, "README.md");
    expect(yerelBaglantilariDenetle(dosya, "[a](docs/YAYIN.md) [b](docs/YOK.md) [c](#bolum)", KOK)).toEqual([
      { dosya: "README.md", hedef: "docs/YOK.md" },
    ]);
  });

  it("README'deki depo içi bağlantıların hepsi vardır", () => {
    const dosya = join(KOK, "README.md");
    expect(yerelBaglantilariDenetle(dosya, readFileSync(dosya, "utf8"), KOK)).toEqual([]);
  });
});
