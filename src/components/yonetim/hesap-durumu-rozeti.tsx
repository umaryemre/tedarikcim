import { Ban, CircleCheck } from "lucide-react";
import { Rozet } from "@/components/ortak/rozet";

export function HesapDurumuRozeti({ askida }: { askida: boolean }) {
  return askida ? (
    <Rozet simge={Ban} className="bg-destructive-zemin text-destructive">
      Askıda
    </Rozet>
  ) : (
    <Rozet simge={CircleCheck} className="bg-success-zemin text-success">
      Açık
    </Rozet>
  );
}
