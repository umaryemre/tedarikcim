import { Sparkles } from "lucide-react";
import { Rozet } from "@/components/ortak/rozet";

/** Yapay zekânın önerdiği her şey bu etiketi taşır. */
export function OneriRozeti() {
  return (
    <Rozet simge={Sparkles} className="text-muted-foreground">
      Öneri
    </Rozet>
  );
}

/** Önerinin neden çıktığını anlatan tek cümle. */
export function OneriNedeni({ children }: { children: string }) {
  return (
    <p className="wrap-anywhere">
      <span className="font-medium">Neden önerildi:</span> {children}
    </p>
  );
}
