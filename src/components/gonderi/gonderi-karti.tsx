import { MapPin } from "lucide-react";
import { OneriNedeni, OneriRozeti } from "@/components/ai/oneri-rozeti";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { IZGARA, KartAltligi, KartIskeleti, ListeKarti } from "@/components/ortak/liste-karti";
import { sayiYaz, tarihYaz } from "@/lib/bicim";
import type { KartGonderisi } from "@/lib/gonderi/sorgular";
import {
  GonderiDurumuRozeti,
  GonderiTuruRozeti,
  KisitliGorunurlukRozeti,
  TUR_SIMGESI,
} from "./rozetler";

/** Akıştaki ilan. `neden` verilirse kart "Öneri" etiketi ve öneri nedeniyle çizilir. */
export function GonderiKarti({
  gonderi,
  neden,
  oncelikli,
  baslikEtiketi,
}: {
  gonderi: KartGonderisi;
  neden?: string;
  oncelikli?: boolean;
  baslikEtiketi?: "h2" | "h3";
}) {
  const { id, tur, baslik, adet, sehir, gorunurluk, durum, olusturulma, kategori, firma, kapak } =
    gonderi;
  return (
    <ListeKarti
      gorsel={kapak}
      simge={TUR_SIMGESI[tur]}
      ust={kategori?.ad ?? "Kategorisiz"}
      baslik={baslik}
      yol={`/gonderi/${id}`}
      oncelikli={oncelikli}
      baslikEtiketi={baslikEtiketi}
      rozetler={
        <>
          {neden && <OneriRozeti />}
          <GonderiTuruRozeti tur={tur} />
          {durum !== "yayinda" && <GonderiDurumuRozeti durum={durum} />}
          {gorunurluk === "dogrulanmis" && <KisitliGorunurlukRozeti />}
        </>
      }
    >
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span>
          <span className="text-xl font-bold tabular-nums">{sayiYaz(adet)}</span> adet
        </span>
        <span className="flex items-center gap-1 self-center wrap-anywhere">
          <MapPin aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          {sehir}
        </span>
      </p>
      {neden && <OneriNedeni>{neden}</OneriNedeni>}
      <KartAltligi firma={firma?.ad}>
        <time dateTime={olusturulma}>{tarihYaz(olusturulma)}</time>
        {firma?.dogrulandi && <DogrulanmisRozeti />}
      </KartAltligi>
    </ListeKarti>
  );
}

export function GonderiListesi({
  gonderiler,
  nedenler,
  baslikEtiketi,
}: {
  gonderiler: readonly KartGonderisi[];
  /** Öneri listesinde ilan kimliğine göre öneri nedeni. */
  nedenler?: ReadonlyMap<string, string>;
  baslikEtiketi?: "h2" | "h3";
}) {
  return (
    <ul className={IZGARA}>
      {gonderiler.map((gonderi, sira) => (
        <li key={gonderi.id} className="min-w-0">
          <GonderiKarti
            gonderi={gonderi}
            neden={nedenler?.get(gonderi.id)}
            oncelikli={sira === 0 && baslikEtiketi !== "h3"}
            baslikEtiketi={baslikEtiketi}
          />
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
          <KartIskeleti key={sira} />
        ))}
      </div>
    </div>
  );
}
