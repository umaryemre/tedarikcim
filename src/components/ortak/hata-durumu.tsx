import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

type HataDurumuProps = {
  /** Ne olduğunu söyler: "Teklifler yüklenemedi". */
  baslik?: string;
  /** Ne yapılabileceğini söyler; teknik ayrıntı yazılmaz. */
  aciklama?: string;
  /** Verilirse "Yeniden dene" düğmesi görünür. */
  yenidenDene?: () => void;
  /** Sayfanın tek içeriğiyse "h1" verilir. */
  baslikEtiketi?: "h1" | "h2" | "h3";
  /** "Yeniden dene"nin yanındaki ikincil yol (ör. "Ana sayfaya dön"). */
  ikincilEylem?: ReactNode;
};

export function HataDurumu({
  baslik = "Bu bölüm yüklenemedi",
  aciklama = "Bağlantınızı denetleyip yeniden deneyin. Sorun sürerse biraz sonra tekrar gelin.",
  yenidenDene,
  baslikEtiketi: Baslik = "h2",
  ikincilEylem,
}: HataDurumuProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-4 rounded-xl border bg-card px-4 py-12 text-center"
    >
      <span aria-hidden className="flex size-16 items-center justify-center rounded-lg bg-destructive-zemin">
        <CircleAlert className="size-8 text-destructive" />
      </span>
      <div className="flex max-w-md flex-col gap-2">
        <Baslik className="text-xl font-bold">{baslik}</Baslik>
        <p className="text-muted-foreground">{aciklama}</p>
      </div>
      {(yenidenDene || ikincilEylem) && (
        <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          {yenidenDene && (
            <Button type="button" onClick={yenidenDene}>
              Yeniden dene
            </Button>
          )}
          {ikincilEylem}
        </div>
      )}
    </div>
  );
}
