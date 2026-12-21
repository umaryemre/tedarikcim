import { CircleCheck, CircleX, EyeOff } from "lucide-react";
import { Rozet } from "@/components/ortak/rozet";

export function StokRozeti({ stokAdedi }: { stokAdedi: number }) {
  return stokAdedi > 0 ? (
    <Rozet simge={CircleCheck} className="border-success text-success">
      Stokta
    </Rozet>
  ) : (
    <Rozet simge={CircleX} className="border-warning text-warning">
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
