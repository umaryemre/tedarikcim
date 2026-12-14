import type { ReactNode } from "react";
import { Inbox, type LucideIcon } from "lucide-react";

type BosDurumProps = {
  /** Neyin boş olduğunu söyler: "Henüz teklif gelmedi". */
  baslik: string;
  /** Neden boş olduğunu ya da ne yapılabileceğini anlatır. */
  aciklama: string;
  simge?: LucideIcon;
  /** Kullanıcının yapabileceği tek ana eylem (düğme ya da bağlantı). */
  eylem?: ReactNode;
  /** Sayfanın tek içeriğiyse "h1" verilir. */
  baslikEtiketi?: "h1" | "h2" | "h3";
};

export function BosDurum({
  baslik,
  aciklama,
  simge: Simge = Inbox,
  eylem,
  baslikEtiketi: Baslik = "h2",
}: BosDurumProps) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed px-4 py-12 text-center">
      <Simge aria-hidden className="size-8 text-muted-foreground" />
      <div className="flex max-w-md flex-col gap-2">
        <Baslik className="text-lg font-semibold">{baslik}</Baslik>
        <p className="text-muted-foreground">{aciklama}</p>
      </div>
      {eylem}
    </div>
  );
}
