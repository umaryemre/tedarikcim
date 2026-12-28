import type { ReactNode } from "react";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { iletisimEpostasi } from "@/lib/site";

export type YasalBolum = { id: string; baslik: string; icerik: ReactNode };

/** Yasal metinlerin ortak gövdesi: başlık, güncelleme tarihi, içindekiler ve bölümler. */
export function YasalMetin({
  baslik,
  ozet,
  guncelleme,
  bolumler,
}: {
  baslik: string;
  ozet: string;
  /** "22 Aralık 2026" biçiminde. */
  guncelleme: string;
  bolumler: readonly YasalBolum[];
}) {
  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-2">
        <SayfaBasligi baslik={baslik}>{ozet}</SayfaBasligi>
        <p className="text-sm text-muted-foreground">Son güncelleme: {guncelleme}</p>
      </div>

      <nav aria-labelledby="icindekiler" className="rounded-lg border bg-muted p-4">
        <h2 id="icindekiler" className="text-lg font-semibold">
          İçindekiler
        </h2>
        <ol className="mt-2 flex list-decimal flex-col pl-6 marker:text-muted-foreground">
          {bolumler.map(({ id, baslik: bolumBasligi }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="inline-flex min-h-11 items-center rounded-md text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
              >
                {bolumBasligi}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {bolumler.map(({ id, baslik: bolumBasligi, icerik }, sira) => (
        <section key={id} id={id} aria-labelledby={`${id}-baslik`} className="flex scroll-mt-4 flex-col gap-3">
          <h2 id={`${id}-baslik`} className="text-lg font-semibold">
            {sira + 1}. {bolumBasligi}
          </h2>
          <div className="flex flex-col gap-3 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1 [&_ul]:pl-6">
            {icerik}
          </div>
        </section>
      ))}
    </article>
  );
}

/** Başvuru adresi; yayında `NEXT_PUBLIC_ILETISIM_EPOSTA` ile verilir. */
export function IletisimAdresi() {
  const eposta = iletisimEpostasi();
  if (!eposta) {
    return <>platformun iletişim adresine (adres yayına alınırken bu sayfaya eklenecektir)</>;
  }
  return (
    <>
      <a href={`mailto:${eposta}`} className="text-primary underline underline-offset-4">
        {eposta}
      </a>{" "}
      adresine
    </>
  );
}
