import type { MetadataRoute } from "next";

export const SITE_ADI = "Tedarikçim";
export const SITE_ACIKLAMASI =
  "Alıcı talebini yazar, üretici ve toptancılar teklif verir; teklifler yan yana karşılaştırılır, sipariş kapora, numune, üretim ve teslim adımlarıyla izlenir.";

/**
 * Sitenin herkese açık adresi: paylaşım görseli, site haritası ve robots.txt bunu kullanır.
 * Sırası: NEXT_PUBLIC_SITE_URL, Vercel'in üretim adresi, yerel adres.
 */
export function siteAdresi(ortam: Record<string, string | undefined> = process.env): URL {
  const adaylar = [
    ortam.NEXT_PUBLIC_SITE_URL,
    ortam.VERCEL_PROJECT_PRODUCTION_URL && `https://${ortam.VERCEL_PROJECT_PRODUCTION_URL}`,
  ];
  for (const aday of adaylar) {
    if (!aday?.trim()) continue;
    try {
      const adres = new URL(aday.trim());
      if (adres.protocol === "https:" || adres.protocol === "http:") return new URL(adres.origin);
    } catch {
      // Geçersiz değer açılışta günlüğe yazılır (src/lib/ortam/denetim.ts); sıradakine geçilir.
    }
  }
  return new URL("http://localhost:3000");
}

/** Yasal metinlerdeki başvuru adresi; tanımlı değilse metin bunu söyler. */
export function iletisimEpostasi(): string | null {
  const deger = process.env.NEXT_PUBLIC_ILETISIM_EPOSTA?.trim();
  return deger && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(deger) ? deger : null;
}

/**
 * Tanıtım sürümü mü? `NEXT_PUBLIC_ORNEK_VERI=1` ise her sayfanın üstünde verinin örnek
 * olduğu yazar. Canlı örnek veri yüklüyken açık tutulur (docs/YAYIN.md).
 */
export function ornekVeriUyarisiAcik(deger: string | undefined = process.env.NEXT_PUBLIC_ORNEK_VERI): boolean {
  return deger?.trim() === "1";
}

/** Arama motorlarına açık, oturum istemeyen sayfalar. */
export const ACIK_SAYFALAR: readonly { yol: string; siklik: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { yol: "/", siklik: "monthly" },
  { yol: "/akis", siklik: "daily" },
  { yol: "/stok", siklik: "daily" },
  { yol: "/kayit", siklik: "yearly" },
  { yol: "/giris", siklik: "yearly" },
  { yol: "/kullanim-kosullari", siklik: "yearly" },
  { yol: "/kvkk", siklik: "yearly" },
];

/** Arama motorunun gezmesi gereksiz ya da oturum isteyen yollar. */
export const GIZLI_YOLLAR = [
  "/api/",
  "/yonetim",
  "/profil",
  "/dogrulama",
  "/tekliflerim",
  "/anlasmalar",
  "/mesajlar",
  "/bildirimler",
  "/uretici-bul",
  "/gonderi/yeni",
  "/stok/yeni",
  "/onay",
  "/parola-sifirla",
];
