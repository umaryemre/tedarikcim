import { Bolum } from "@/components/ortak/bolum";
import type { Taraf } from "@/lib/anlasma/kurallar";
import type { AnlasmaAyrintisi } from "@/lib/anlasma/liste";
import { yanitlayabilirMi } from "@/lib/itiraz/kurallar";
import type { Itiraz } from "@/lib/itiraz/liste";
import { ItirazKaydi } from "./itiraz-kaydi";
import { YanitFormu } from "./yanit-formu";

/** Sipariş ekranındaki itirazlar; açık itirazda karşı tarafa yanıt formu gösterilir. */
export function ItirazBolumu({
  anlasma,
  ben,
  itirazlar,
}: {
  anlasma: AnlasmaAyrintisi;
  ben: Taraf;
  itirazlar: Itiraz[];
}) {
  if (itirazlar.length === 0) return null;
  const benimId = ben === "alici" ? anlasma.alici_id : anlasma.saglayici_id;
  return (
    <Bolum baslik="İtiraz">
      <ul className="flex flex-col divide-y">
        {itirazlar.map((itiraz) => (
          <li key={itiraz.id} className="py-6 first:pt-0 last:pb-0">
            <ItirazKaydi itiraz={itiraz} anlasma={anlasma} kullaniciId={benimId}>
              {yanitlayabilirMi(itiraz, benimId) ? (
                <YanitFormu itirazId={itiraz.id} />
              ) : (
                itiraz.durum === "acik" && (
                  <p className="text-muted-foreground">Karşı taraf henüz yanıt vermedi.</p>
                )
              )}
            </ItirazKaydi>
          </li>
        ))}
      </ul>
    </Bolum>
  );
}
