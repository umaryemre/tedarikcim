import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AskiUyarisi } from "@/components/ortak/aski-uyarisi";
import { OrnekVeriUyarisi } from "@/components/ortak/ornek-veri-uyarisi";
import { MARKA_BAGLANTISI, MarkaIsareti } from "@/components/ortak/marka";
import { HesapMenusu, UstMenu } from "@/components/ortak/ust-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_ACIKLAMASI, SITE_ADI, siteAdresi } from "@/lib/site";
import { yaziTipi } from "@/lib/yazi-tipi";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: siteAdresi(),
  applicationName: SITE_ADI,
  title: {
    default: `${SITE_ADI}: üretici ve toptancıdan teklif alın`,
    template: `%s | ${SITE_ADI}`,
  },
  description: SITE_ACIKLAMASI,
  // Paylaşım görseli `opengraph-image.tsx` dosyasından gelir.
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: SITE_ADI,
    url: "/",
    description: SITE_ACIKLAMASI,
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

const YASAL_BAGLANTILAR = [
  { ad: "Kullanım koşulları", yol: "/kullanim-kosullari" },
  { ad: "KVKK aydınlatma metni", yol: "/kvkk" },
  { ad: "Görsel kaynakları", yol: "/gorsel-kaynaklari" },
] as const;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${yaziTipi.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col overflow-x-clip font-sans">
        <OrnekVeriUyarisi />
        <header className="koyu-zemin">
          <div className="mx-auto w-full max-w-6xl px-4 pt-2 sm:px-6">
            <div className="flex h-12 items-center justify-between gap-4">
              <Link
                href="/"
                className={MARKA_BAGLANTISI}
              >
                <MarkaIsareti />
                Tedarikçim
              </Link>
              <Suspense fallback={<Skeleton aria-hidden className="h-8 w-36 bg-accent" />}>
                <HesapMenusu />
              </Suspense>
            </div>
            <div className="mt-1 h-11 overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
              <Suspense fallback={<Skeleton aria-hidden className="my-1.5 h-8 w-64 bg-accent" />}>
                <UstMenu />
              </Suspense>
            </div>
          </div>
        </header>
        {/* Yükleme sürerken alt alan ekranın altında durur; içerik gelince kaymaz. */}
        <main className="mx-auto w-full max-w-6xl flex-1 has-data-yukleniyor:min-h-dvh px-4 py-8 sm:px-6 sm:py-10">
          <Suspense>
            <AskiUyarisi />
          </Suspense>
          {children}
        </main>
        <footer className="koyu-zemin mt-8">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-3">
              <MarkaIsareti />
              <p>Tedarikçim, Bartın Üniversitesi’nde hazırlanan bir final projesidir.</p>
            </div>
            <nav aria-label="Yasal metinler">
              <ul className="flex flex-wrap gap-x-4">
                {YASAL_BAGLANTILAR.map(({ ad, yol }) => (
                  <li key={yol}>
                    <Link
                      href={yol}
                      className="inline-flex min-h-11 items-center rounded-md underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {ad}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
