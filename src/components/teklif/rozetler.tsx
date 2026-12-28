import { Ban, CircleCheck, CircleX, Clock, Hourglass } from "lucide-react";
import { Rozet } from "@/components/ortak/rozet";
import { TEKLIF_DURUMU_ETIKETI } from "@/lib/etiketler";
import type { TeklifDurumu } from "@/lib/teklif/kurallar";

const GORUNUM = {
  beklemede: { simge: Clock, renk: undefined },
  kabul: { simge: CircleCheck, renk: "bg-success-zemin text-success" },
  ret: { simge: CircleX, renk: "bg-destructive-zemin text-destructive" },
  geri_cekildi: { simge: Ban, renk: "text-muted-foreground" },
  suresi_doldu: { simge: Hourglass, renk: "bg-warning-zemin text-warning" },
};

/** `durum`, `gecerliDurum()` sonucudur: süresi geçen teklif "Beklemede" görünmez. */
export function TeklifDurumuRozeti({ durum }: { durum: TeklifDurumu }) {
  const { simge, renk } = GORUNUM[durum];
  return (
    <Rozet simge={simge} className={renk}>
      {TEKLIF_DURUMU_ETIKETI[durum]}
    </Rozet>
  );
}
