import Link from "next/link";
import { Bilgi } from "@/components/ortak/bilgi";
import { Card, CardContent } from "@/components/ui/card";
import type { ListedekiAnlasma } from "@/lib/anlasma/liste";
import { durumCumlesi } from "@/lib/anlasma/metin";
import { paraYaz, sayiYaz, tarihYaz } from "@/lib/bicim";
import { toplamMaliyet } from "@/lib/teklif/kurallar";
import { AnlasmaDurumuRozeti, SiraSizdeRozeti } from "./rozetler";

export function AnlasmaKarti({
  anlasma,
  kullaniciId,
}: {
  anlasma: ListedekiAnlasma;
  kullaniciId: string;
}) {
  const ben = anlasma.alici_id === kullaniciId ? "alici" : "saglayici";
  return (
    <Card className="h-full py-4 shadow-none">
      <CardContent className="flex h-full flex-col gap-4 px-4">
        <div className="flex flex-wrap gap-2">
          {anlasma.sira_kimde === kullaniciId && <SiraSizdeRozeti />}
          <AnlasmaDurumuRozeti durum={anlasma.durum} />
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-lg font-semibold wrap-anywhere">
            <Link
              href={`/anlasmalar/${anlasma.id}`}
              className="rounded-md outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {anlasma.baslik}
            </Link>
          </h3>
          {anlasma.parca_ad && (
            <p className="text-muted-foreground wrap-anywhere">Parça: {anlasma.parca_ad}</p>
          )}
          <p>{durumCumlesi({ ...anlasma, ben })}</p>
        </div>
        <dl className="mt-auto grid grid-cols-2 gap-4">
          <Bilgi ad={ben === "alici" ? "Firma" : "Alıcı"}>
            {ben === "alici" ? anlasma.saglayici_ad : anlasma.alici_ad}
          </Bilgi>
          <Bilgi ad="Adet">{sayiYaz(anlasma.adet)}</Bilgi>
          <Bilgi ad="Toplam">{paraYaz(toplamMaliyet(anlasma, anlasma.adet))}</Bilgi>
          <Bilgi ad="Anlaşma tarihi">{tarihYaz(anlasma.olusturulma)}</Bilgi>
        </dl>
      </CardContent>
    </Card>
  );
}
