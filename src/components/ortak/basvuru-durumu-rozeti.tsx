import { CircleCheck, CircleX, Clock } from "lucide-react";
import { cn } from "cn";
import { BASVURU_DURUMU_ETIKETI } from "@/lib/etiketler";

const GORUNUM = {
  beklemede: { simge: Clock, renk: "border-warning text-warning" },
  onaylandi: { simge: CircleCheck, renk: "border-success text-success" },
  reddedildi: { simge: CircleX, renk: "border-destructive text-destructive" },
};

export function BasvuruDurumuRozeti({ durum }: { durum: keyof typeof GORUNUM }) {
  const { simge: Simge, renk } = GORUNUM[durum];
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-md border px-2 py-1 text-sm font-medium",
        renk,
      )}
    >
      <Simge aria-hidden className="size-4" />
      {BASVURU_DURUMU_ETIKETI[durum]}
    </span>
  );
}
