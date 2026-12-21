import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { AskiUyarisi } from "@/components/ortak/aski-uyarisi";
import { UstMenu } from "@/components/ortak/ust-menu";
import { Skeleton } from "@/components/ui/skeleton";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: {
    default: "Tedarikçim",
    template: "%s | Tedarikçim",
  },
  description:
    "Alıcıları üretici ve toptancılarla buluşturan, talep, teklif ve sipariş takibini tek yerde toplamayı amaçlayan B2B platformu.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${geist.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 px-4 py-2 sm:px-6">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-md text-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Tedarikçim
            </Link>
            <Suspense fallback={<Skeleton aria-hidden className="h-11 w-40" />}>
              <UstMenu />
            </Suspense>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
          <Suspense>
            <AskiUyarisi />
          </Suspense>
          {children}
        </main>
        <footer className="border-t">
          <p className="mx-auto w-full max-w-5xl px-4 py-6 text-sm text-muted-foreground sm:px-6">
            Tedarikçim, Bartın Üniversitesi’nde hazırlanan bir final projesidir.
          </p>
        </footer>
      </body>
    </html>
  );
}
