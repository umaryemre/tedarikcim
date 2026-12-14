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
};

export function HataDurumu({
  baslik = "Bu bölüm yüklenemedi",
  aciklama = "Bağlantınızı denetleyip yeniden deneyin. Sorun sürerse biraz sonra tekrar gelin.",
  yenidenDene,
  baslikEtiketi: Baslik = "h2",
}: HataDurumuProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-4 rounded-lg border px-4 py-12 text-center"
    >
      <CircleAlert aria-hidden className="size-8 text-destructive" />
      <div className="flex max-w-md flex-col gap-2">
        <Baslik className="text-lg font-semibold">{baslik}</Baslik>
        <p className="text-muted-foreground">{aciklama}</p>
      </div>
      {yenidenDene && (
        <Button type="button" onClick={yenidenDene}>
          Yeniden dene
        </Button>
      )}
    </div>
  );
}
