import { Gavel, MessageSquareReply, TriangleAlert } from "lucide-react";
import { Rozet } from "@/components/ortak/rozet";
import { ITIRAZ_DURUMU_ETIKETI } from "@/lib/etiketler";
import type { ItirazDurumu } from "@/lib/itiraz/kurallar";

const GORUNUM = {
  acik: { simge: TriangleAlert, renk: "bg-destructive-zemin text-destructive" },
  yanitlandi: { simge: MessageSquareReply, renk: "bg-warning-zemin text-warning" },
  karara_baglandi: { simge: Gavel, renk: "bg-success-zemin text-success" },
};

export function ItirazDurumuRozeti({ durum }: { durum: ItirazDurumu }) {
  const { simge, renk } = GORUNUM[durum];
  return (
    <Rozet simge={simge} className={renk}>
      {ITIRAZ_DURUMU_ETIKETI[durum]}
    </Rozet>
  );
}
