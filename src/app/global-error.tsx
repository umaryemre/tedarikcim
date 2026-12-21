"use client";

import { Geist } from "next/font/google";
import { useEffect } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

/**
 * Kök düzenin kendisi hata verirse onun yerine gösterilir; bu yüzden kendi `<html>`,
 * yazı tipi ve stilini taşır. Üst menü veritabanı istediği için burada yalnızca site adı
 * vardır. Ana sayfa bağlantısı sayfayı baştan yükler: bozuk istemci durumu taşınmaz.
 *
 * Bu dosya her sayfanın koduna girer; bu yüzden `HataDurumu` ve `Button` yerine yalnızca
 * `button-variants` kullanılır (Radix Slot gibi bağımlılıklar her sayfaya yüklenmesin).
 * Görünüm `HataDurumu` ile aynıdır.
 */
export default function GenelHata({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="tr" className={`${geist.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <title>Bir sorun oluştu | Tedarikçim</title>
        <header className="border-b">
          <div className="mx-auto flex h-15 w-full max-w-5xl items-center px-4 sm:px-6">
            {/* Bilerek <a>: sayfa baştan yüklenir, bozuk istemci durumu taşınmaz. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="inline-flex min-h-11 items-center rounded-md text-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Tedarikçim
            </a>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
          <div
            role="alert"
            className="flex flex-col items-center gap-4 rounded-lg border px-4 py-12 text-center"
          >
            <div className="flex max-w-md flex-col gap-2">
              <h1 className="text-lg font-semibold">Bir sorun oluştu</h1>
              <p className="text-muted-foreground">
                Sayfa açılırken beklenmeyen bir hata oldu. Yeniden deneyin ya da ana sayfaya dönün;
                sorun sürerse biraz sonra tekrar gelin.
              </p>
            </div>
            <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
              <button type="button" onClick={retry} className={buttonVariants()}>
                Yeniden dene
              </button>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/" className={buttonVariants({ variant: "outline" })}>
                Ana sayfaya dön
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
