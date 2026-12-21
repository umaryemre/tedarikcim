import { CircleCheck, CircleX, Clock } from "lucide-react";
import { BASVURU_DURUMU_ETIKETI } from "@/lib/etiketler";
import { Rozet } from "./rozet";

const GORUNUM = {
  beklemede: { simge: Clock, renk: "border-warning text-warning" },
  onaylandi: { simge: CircleCheck, renk: "border-success text-success" },
  reddedildi: { simge: CircleX, renk: "border-destructive text-destructive" },
};

export function BasvuruDurumuRozeti({ durum }: { durum: keyof typeof GORUNUM }) {
  const { simge, renk } = GORUNUM[durum];
  return (
    <Rozet simge={simge} className={renk}>
      {BASVURU_DURUMU_ETIKETI[durum]}
    </Rozet>
  );
}
