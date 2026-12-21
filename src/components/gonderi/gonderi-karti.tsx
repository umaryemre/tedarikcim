import { OneriNedeni, OneriRozeti } from "@/components/ai/oneri-rozeti";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { IZGARA, ListeKarti } from "@/components/ortak/liste-karti";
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

/** Akıştaki ilan. `neden` verilirse kart "Öneri" etiketi ve öneri nedeniyle çizilir. */
export function GonderiKarti({ gonderi, neden }: { gonderi: KartGonderisi; neden?: string }) {
  const { id, tur, baslik, adet, sehir, gorunurluk, durum, olusturulma, kategori, firma, kapak } =
    gonderi;
  return (
    <ListeKarti
      gorsel={kapak}
      simge={TUR_SIMGESI[tur]}
      baslik={baslik}
      yol={`/gonderi/${id}`}
      rozetler={
        <>
          {neden && <OneriRozeti />}
          <GonderiTuruRozeti tur={tur} />
          {durum !== "yayinda" && <GonderiDurumuRozeti durum={durum} />}
          {gorunurluk === "dogrulanmis" && <KisitliGorunurlukRozeti />}
        </>
      }
    >
      {neden && <OneriNedeni>{neden}</OneriNedeni>}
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
    </ListeKarti>
  );
}

export function GonderiListesi({
  gonderiler,
  nedenler,
}: {
  gonderiler: readonly KartGonderisi[];
  /** Öneri listesinde ilan kimliğine göre öneri nedeni. */
  nedenler?: ReadonlyMap<string, string>;
}) {
  return (
    <ul className={IZGARA}>
      {gonderiler.map((gonderi) => (
        <li key={gonderi.id} className="min-w-0">
          <GonderiKarti gonderi={gonderi} neden={nedenler?.get(gonderi.id)} />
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
    <div role="status" data-yukleniyor>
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
