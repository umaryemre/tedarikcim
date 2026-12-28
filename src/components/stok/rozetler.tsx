import { CircleCheck, CircleX, EyeOff } from "lucide-react";
import { Rozet } from "@/components/ortak/rozet";

export function StokRozeti({ stokAdedi }: { stokAdedi: number }) {
  return stokAdedi > 0 ? (
    <Rozet simge={CircleCheck} className="bg-success-zemin text-success">
      Stokta
    </Rozet>
  ) : (
    <Rozet simge={CircleX} className="bg-warning-zemin text-warning">
      Stokta yok
    </Rozet>
  );
}

export function KatalogDisiRozeti() {
  return (
    <Rozet simge={EyeOff} className="text-muted-foreground">
      Katalogda değil
    </Rozet>
  );
}
