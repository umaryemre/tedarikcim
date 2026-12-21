import Image from "next/image";
import Link from "next/link";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { sayiYaz, tarihYaz } from "@/lib/bicim";
import type { KartGonderisi } from "@/lib/gonderi/sorgular";
import {
  GonderiDurumuRozeti,
  GonderiTuruRozeti,
  KisitliGorunurlukRozeti,
  TUR_SIMGESI,
} from "./rozetler";

/** Akıştaki ilan. Görseli olmayan kart, aynı alanda türün simgesini gösterir. */
export function GonderiKarti({ gonderi }: { gonderi: KartGonderisi }) {
  const { id, tur, baslik, adet, sehir, gorunurluk, durum, olusturulma, kategori, firma, kapak } =
    gonderi;
  const Simge = TUR_SIMGESI[tur];
  return (
    <Card className="relative h-full py-4 shadow-none has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring">
      <CardContent className="flex gap-4 px-4">
        <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted sm:size-32">
          {kapak ? (
            <Image
              src={kapak}
              alt=""
              fill
              sizes="(min-width: 640px) 128px, 80px"
              className="object-cover"
            />
          ) : (
            <Simge aria-hidden className="size-8 text-muted-foreground" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <GonderiTuruRozeti tur={tur} />
            {durum !== "yayinda" && <GonderiDurumuRozeti durum={durum} />}
            {gorunurluk === "dogrulanmis" && <KisitliGorunurlukRozeti />}
          </div>
          <h2 className="text-lg font-semibold wrap-anywhere">
            {/* Kartın tamamı tıklanır; ekran okuyucu tek bağlantı görür. */}
            <Link href={`/gonderi/${id}`} className="outline-none after:absolute after:inset-0 hover:underline">
              {baslik}
            </Link>
          </h2>
          <p className="wrap-anywhere">
            {sayiYaz(adet)} adet · {kategori?.ad ?? "Kategorisiz"} · {sehir}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
            <span className="wrap-anywhere">{firma?.ad ?? "Firma bilgisi eklenmemiş"}</span>
            {firma?.dogrulandi && <DogrulanmisRozeti />}
          </div>
          <p className="text-sm text-muted-foreground">
            <time dateTime={olusturulma}>{tarihYaz(olusturulma)}</time>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

/** İlan ve ürün kartlarının ortak ızgarası. */
export const IZGARA = "grid gap-4 lg:grid-cols-2";

export function GonderiListesi({ gonderiler }: { gonderiler: readonly KartGonderisi[] }) {
  return (
    <ul className={IZGARA}>
      {gonderiler.map((gonderi) => (
        <li key={gonderi.id} className="min-w-0">
          <GonderiKarti gonderi={gonderi} />
        </li>
      ))}
    </ul>
  );
}

/** Akış yüklenirken kartların yerini tutar. */
export function GonderiListesiIskeleti({
  kart = 6,
  etiket = "İlanlar yükleniyor…",
}: {
  kart?: number;
  etiket?: string;
}) {
  return (
    <div role="status">
      <span className="sr-only">{etiket}</span>
      <div aria-hidden className={IZGARA}>
        {Array.from({ length: kart }, (_, sira) => (
          <Card key={sira} className="py-4 shadow-none">
            <CardContent className="flex gap-4 px-4">
              <Skeleton className="size-20 shrink-0 sm:size-32" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-24" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
