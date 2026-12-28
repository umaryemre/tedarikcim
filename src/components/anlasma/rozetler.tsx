import {
  Ban,
  BellRing,
  CircleCheck,
  CircleX,
  Clock,
  Factory,
  Handshake,
  PackageCheck,
  PackageOpen,
  ThumbsUp,
  TriangleAlert,
  Truck,
  Wallet,
} from "lucide-react";
import { Rozet } from "@/components/ortak/rozet";
import type { AnlasmaDurumu, KaporaSonucu } from "@/lib/anlasma/kurallar";
import { ANLASMA_DURUMU_ETIKETI } from "@/lib/etiketler";

const GORUNUM = {
  anlasildi: { simge: Handshake, renk: undefined },
  kapora_gonderildi: { simge: Wallet, renk: undefined },
  kapora_onaylandi: { simge: Wallet, renk: undefined },
  numune_gonderildi: { simge: PackageOpen, renk: undefined },
  numune_onaylandi: { simge: ThumbsUp, renk: undefined },
  uretimde: { simge: Factory, renk: undefined },
  teslim_edildi: { simge: Truck, renk: undefined },
  tamamlandi: { simge: PackageCheck, renk: "bg-success-zemin text-success" },
  iptal: { simge: Ban, renk: "text-muted-foreground" },
  itirazda: { simge: TriangleAlert, renk: "bg-destructive-zemin text-destructive" },
};

export function AnlasmaDurumuRozeti({ durum }: { durum: AnlasmaDurumu }) {
  const { simge, renk } = GORUNUM[durum];
  return (
    <Rozet simge={simge} className={renk}>
      {ANLASMA_DURUMU_ETIKETI[durum]}
    </Rozet>
  );
}

export function SiraSizdeRozeti() {
  return (
    <Rozet simge={BellRing} className="bg-primary-zemin text-primary">
      Sıra sizde
    </Rozet>
  );
}

const KAPORA_GORUNUMU = {
  bekliyor: { simge: Clock, renk: "bg-warning-zemin text-warning", ad: "Onay bekliyor" },
  onaylandi: { simge: CircleCheck, renk: "bg-success-zemin text-success", ad: "Alındı" },
  ulasmadi: { simge: CircleX, renk: "bg-destructive-zemin text-destructive", ad: "Ulaşmadı" },
};

export function KaporaSonucuRozeti({ sonuc }: { sonuc: KaporaSonucu }) {
  const { simge, renk, ad } = KAPORA_GORUNUMU[sonuc];
  return (
    <Rozet simge={simge} className={renk}>
      {ad}
    </Rozet>
  );
}
