import { Bolum } from "@/components/ortak/bolum";
import type { Taraf } from "@/lib/anlasma/kurallar";
import { EN_COK_OLAY, type AnlasmaAyrintisi } from "@/lib/anlasma/liste";
import { olayAdi } from "@/lib/anlasma/metin";
import { zamanYaz } from "@/lib/bicim";

function yapan(anlasma: AnlasmaAyrintisi, yapanId: string | null, ben: Taraf | null): string {
  const taraf: Taraf | null =
    yapanId === anlasma.alici_id ? "alici" : yapanId === anlasma.saglayici_id ? "saglayici" : null;
  if (!taraf) return "Yönetici";
  if (taraf === ben) return "Siz";
  return taraf === "alici" ? anlasma.alici_ad : anlasma.saglayici_ad;
}

/** Kim, ne zaman, hangi adımı yaptı; en yeni üstte. Yönetici ekranında `ben` null olur. */
export function ZamanCizelgesi({ anlasma, ben }: { anlasma: AnlasmaAyrintisi; ben: Taraf | null }) {
  return (
    <Bolum baslik="Zaman çizelgesi">
      <ol className="flex flex-col divide-y">
        {anlasma.olaylar.map((olay) => (
          <li key={olay.id} className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0">
            <p className="font-semibold">{olayAdi(olay.onceki_durum, olay.yeni_durum)}</p>
            <p className="text-sm text-muted-foreground wrap-anywhere">
              {yapan(anlasma, olay.yapan_id, ben)},{" "}
              <time dateTime={olay.olusturulma}>{zamanYaz(olay.olusturulma)}</time>
            </p>
            {olay.aciklama && (
              <p className="whitespace-pre-line wrap-anywhere">{olay.aciklama}</p>
            )}
          </li>
        ))}
      </ol>
      {anlasma.olaylar.length >= EN_COK_OLAY && (
        <p className="text-sm text-muted-foreground">Son {EN_COK_OLAY} olay gösteriliyor.</p>
      )}
    </Bolum>
  );
}
