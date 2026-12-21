import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { AskiUyarisi } from "@/components/ortak/aski-uyarisi";
import { OrnekVeriUyarisi } from "@/components/ortak/ornek-veri-uyarisi";
import { HesapMenusu, UstMenu } from "@/components/ortak/ust-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_ACIKLAMASI, SITE_ADI, siteAdresi } from "@/lib/site";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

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
] as const;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${geist.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <OrnekVeriUyarisi />
        <header className="border-b">
          <div className="mx-auto w-full max-w-5xl px-4 py-2 sm:px-6">
            <div className="flex h-11 items-center justify-between gap-4">
              <Link
                href="/"
                className="inline-flex min-h-11 items-center rounded-md text-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Tedarikçim
              </Link>
              <Suspense fallback={<Skeleton aria-hidden className="h-8 w-36" />}>
                <HesapMenusu />
              </Suspense>
            </div>
            <div className="h-11 overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
              <Suspense fallback={<Skeleton aria-hidden className="my-1.5 h-8 w-64" />}>
                <UstMenu />
              </Suspense>
            </div>
          </div>
        </header>
        {/* Yükleme sürerken alt alan ekranın altında durur; içerik gelince kaymaz. */}
        <main className="mx-auto w-full max-w-5xl flex-1 has-data-yukleniyor:min-h-dvh px-4 py-8 sm:px-6 sm:py-12">
          <Suspense>
            <AskiUyarisi />
          </Suspense>
          {children}
        </main>
        <footer className="border-t">
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>Tedarikçim, Bartın Üniversitesi’nde hazırlanan bir final projesidir.</p>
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
