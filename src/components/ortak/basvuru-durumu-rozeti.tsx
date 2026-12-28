import { CircleCheck, CircleX, Clock } from "lucide-react";
import { BASVURU_DURUMU_ETIKETI } from "@/lib/etiketler";
import { Rozet } from "./rozet";

const GORUNUM = {
  beklemede: { simge: Clock, renk: "bg-warning-zemin text-warning" },
  onaylandi: { simge: CircleCheck, renk: "bg-success-zemin text-success" },
  reddedildi: { simge: CircleX, renk: "bg-destructive-zemin text-destructive" },
};

export function BasvuruDurumuRozeti({ durum }: { durum: keyof typeof GORUNUM }) {
  const { simge, renk } = GORUNUM[durum];
  return (
    <Rozet simge={simge} className={renk}>
      {BASVURU_DURUMU_ETIKETI[durum]}
    </Rozet>
  );
}
