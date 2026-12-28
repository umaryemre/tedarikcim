"use client";

import { useEffect } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { MARKA_BAGLANTISI, MarkaIsareti } from "@/components/ortak/marka";
import { yaziTipi } from "@/lib/yazi-tipi";
import "./globals.css";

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
    <html lang="tr" className={`${yaziTipi.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <title>Bir sorun oluştu | Tedarikçim</title>
        <header className="koyu-zemin">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
            {/* Bilerek <a>: sayfa baştan yüklenir, bozuk istemci durumu taşınmaz. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className={MARKA_BAGLANTISI}
            >
              <MarkaIsareti />
              Tedarikçim
            </a>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
          <div
            role="alert"
            className="flex flex-col items-center gap-4 rounded-xl border bg-card px-4 py-12 text-center"
          >
            <div className="flex max-w-md flex-col gap-2">
              <h1 className="text-2xl font-bold">Bir sorun oluştu</h1>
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
