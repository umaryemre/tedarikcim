import { Ban, CircleCheck, Flag } from "lucide-react";
import { Rozet } from "@/components/ortak/rozet";
import { SIKAYET_DURUMU_ETIKETI } from "@/lib/etiketler";
import type { SikayetDurumu } from "@/lib/sikayet/sema";

const GORUNUM = {
  yeni: { simge: Flag, renk: "bg-warning-zemin text-warning" },
  hakli: { simge: Ban, renk: "bg-destructive-zemin text-destructive" },
  yersiz: { simge: CircleCheck, renk: "bg-success-zemin text-success" },
};

export function SikayetDurumuRozeti({ durum }: { durum: SikayetDurumu }) {
  const { simge, renk } = GORUNUM[durum];
  return (
    <Rozet simge={simge} className={renk}>
      {SIKAYET_DURUMU_ETIKETI[durum]}
    </Rozet>
  );
}
