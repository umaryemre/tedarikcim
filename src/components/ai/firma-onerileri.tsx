import { Factory } from "lucide-react";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { IZGARA, ListeKarti } from "@/components/ortak/liste-karti";
import { PuanOzeti } from "@/components/puan/puan-degeri";
import { sayiYaz } from "@/lib/bicim";
import type { FirmaOnerisi } from "@/lib/ai/eslestirme";
import { OneriNedeni, OneriRozeti } from "./oneri-rozeti";

type BaslikEtiketi = "h2" | "h4";

function FirmaOneriKarti({ firma, baslikEtiketi }: { firma: FirmaOnerisi; baslikEtiketi?: BaslikEtiketi }) {
  return (
    <ListeKarti
      simge={Factory}
      baslik={firma.ad}
      yol={`/firma/${firma.id}`}
      baslikEtiketi={baslikEtiketi}
      rozetler={
        <>
          <OneriRozeti />
          {firma.dogrulandi && <DogrulanmisRozeti />}
        </>
      }
    >
      <OneriNedeni>{firma.neden}</OneriNedeni>
      <p className="text-muted-foreground wrap-anywhere">
        {firma.sehir} · {sayiYaz(firma.tamamlanan_is_sayisi)} tamamlanan iş
      </p>
      <PuanOzeti ortalama={firma.puan_ortalamasi} sayi={firma.puan_sayisi} />
    </ListeKarti>
  );
}

export function FirmaOnerileri({
  firmalar,
  baslikEtiketi,
}: {
  firmalar: readonly FirmaOnerisi[];
  baslikEtiketi?: BaslikEtiketi;
}) {
  return (
    <ul className={baslikEtiketi === "h4" ? "flex flex-col gap-4" : IZGARA}>
      {firmalar.map((firma) => (
        <li key={firma.id} className="min-w-0">
          <FirmaOneriKarti firma={firma} baslikEtiketi={baslikEtiketi} />
        </li>
      ))}
    </ul>
  );
}
