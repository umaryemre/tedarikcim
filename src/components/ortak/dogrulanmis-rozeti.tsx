import { BadgeCheck } from "lucide-react";
import { Rozet } from "./rozet";

/** Doğrulanmış firma işareti. Her ekranda bu bileşen kullanılır. */
export function DogrulanmisRozeti() {
  return (
    <Rozet simge={BadgeCheck} className="bg-success-zemin text-success">
      Doğrulanmış
    </Rozet>
  );
}
