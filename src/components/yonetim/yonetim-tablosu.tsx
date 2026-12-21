import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export type Sutun<T> = { ad: string; icerik: (satir: T) => ReactNode };

/**
 * Yönetim listelerinin ortak düzeni: geniş ekranda tablo, dar ekranda aynı sırayla
 * kartlar. İlk sütun satırın adıdır ve ayrıntı sayfasına gider.
 */
export function YonetimTablosu<T extends { id: string }>({
  aciklama,
  satirlar,
  sutunlar: [baslik, ...sutunlar],
}: {
  /** Ekran okuyucuya okunan tablo adı. */
  aciklama: string;
  satirlar: readonly T[];
  sutunlar: readonly [Sutun<T>, ...Sutun<T>[]];
}) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">{aciklama}</caption>
          <thead>
            <tr className="border-b bg-muted text-muted-foreground">
              {[baslik, ...sutunlar].map(({ ad }) => (
                <th key={ad} scope="col" className="p-3 text-left font-medium">
                  {ad}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {satirlar.map((satir) => (
              <tr key={satir.id} className="align-top">
                <th scope="row" className="min-w-40 p-3 text-left font-semibold wrap-anywhere">
                  {baslik.icerik(satir)}
                </th>
                {sutunlar.map(({ ad, icerik }) => (
                  <td key={ad} className="p-3 wrap-anywhere">
                    {icerik(satir)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul aria-label={aciklama} className="flex flex-col gap-4 md:hidden">
        {satirlar.map((satir) => (
          <li key={satir.id}>
            <Card className="py-4 shadow-none">
              <CardContent className="flex flex-col gap-2 px-4">
                <h2 className="font-semibold wrap-anywhere">{baslik.icerik(satir)}</h2>
                <dl className="flex flex-col divide-y">
                  {sutunlar.map(({ ad, icerik }) => (
                    <div key={ad} className="flex items-start justify-between gap-4 py-2">
                      <dt className="shrink-0 text-muted-foreground">{ad}</dt>
                      <dd className="min-w-0 text-right wrap-anywhere">{icerik(satir)}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Satırın ayrıntı sayfasına giden adı. */
export function SatirBaglantisi({ yol, children }: { yol: string; children: string }) {
  return (
    <Link
      href={yol}
      className="inline-flex min-h-11 items-center rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0"
    >
      {children}
    </Link>
  );
}

/** İmleçli listenin gezinmesi; sıralama yönünden bağımsızdır. */
export function ListeGezinme({
  ad,
  basYolu,
  sonrakiYol,
}: {
  /** Listelenen şey: "başvurular". */
  ad: string;
  /** İlk sayfada verilmez. */
  basYolu?: string | null;
  /** Son sayfada verilmez. */
  sonrakiYol?: string | null;
}) {
  if (!basYolu && !sonrakiYol) return null;
  return (
    <nav aria-label="Sayfalar" className="flex flex-col gap-2 sm:flex-row">
      {basYolu && (
        <Button asChild variant="outline">
          <Link href={basYolu}>Listenin başına dön</Link>
        </Button>
      )}
      {sonrakiYol && (
        <Button asChild variant="outline">
          <Link href={sonrakiYol}>Sonraki {ad}</Link>
        </Button>
      )}
    </nav>
  );
}
