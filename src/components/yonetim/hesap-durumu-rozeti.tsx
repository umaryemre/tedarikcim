import { Ban, CircleCheck } from "lucide-react";
import { Rozet } from "@/components/ortak/rozet";

export function HesapDurumuRozeti({ askida }: { askida: boolean }) {
  return askida ? (
    <Rozet simge={Ban} className="border-destructive text-destructive">
      Askıda
    </Rozet>
  ) : (
    <Rozet simge={CircleCheck} className="border-success text-success">
      Açık
    </Rozet>
  );
}
