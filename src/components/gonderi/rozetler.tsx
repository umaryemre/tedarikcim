import { Ban, CircleCheck, CircleX, Factory, Lock, ShoppingCart, Warehouse } from "lucide-react";
import { Rozet } from "@/components/ortak/rozet";
import { GONDERI_DURUMU_ETIKETI, GONDERI_TURU_ETIKETI, GORUNURLUK_ETIKETI } from "@/lib/etiketler";
import type { GonderiDurumu, GonderiTuru } from "@/lib/gonderi/kurallar";

export const TUR_SIMGESI = {
  uretim_talebi: Factory,
  toptan_alim: ShoppingCart,
  stok_ilani: Warehouse,
};

/** İlan türü. Üç tür aynı kartı kullanır, yalnızca bu etiketle ayrışır. */
export function GonderiTuruRozeti({ tur }: { tur: GonderiTuru }) {
  return <Rozet simge={TUR_SIMGESI[tur]} className="bg-foreground text-card">{GONDERI_TURU_ETIKETI[tur]}</Rozet>;
}

const DURUM_GORUNUMU = {
  yayinda: { simge: CircleCheck, renk: "bg-success-zemin text-success" },
  kapandi: { simge: CircleX, renk: "bg-warning-zemin text-warning" },
  kaldirildi: { simge: Ban, renk: "bg-destructive-zemin text-destructive" },
};

export function GonderiDurumuRozeti({ durum }: { durum: GonderiDurumu }) {
  const { simge, renk } = DURUM_GORUNUMU[durum];
  return (
    <Rozet simge={simge} className={renk}>
      {GONDERI_DURUMU_ETIKETI[durum]}
    </Rozet>
  );
}

export function KisitliGorunurlukRozeti() {
  return (
    <Rozet simge={Lock} className="text-muted-foreground">
      {GORUNURLUK_ETIKETI.dogrulanmis}
    </Rozet>
  );
}
