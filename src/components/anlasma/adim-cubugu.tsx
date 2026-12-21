import { Circle, CircleCheck, CircleDot, CirclePause, TriangleAlert } from "lucide-react";
import { cn } from "cn";
import type { Adim, AdimHali } from "@/lib/anlasma/kurallar";
import { adimAdi, type MetinBaglami } from "@/lib/anlasma/metin";

const GORUNUM = {
  tamam: { simge: CircleCheck, cizgi: "border-success", renk: "text-success", metin: "Tamamlandı" },
  simdi: { simge: CircleDot, cizgi: "border-primary", renk: "text-primary", metin: "Şimdi" },
  sonra: { simge: Circle, cizgi: "border-border", renk: "text-muted-foreground", metin: "Sonra" },
  durdu: { simge: CirclePause, cizgi: "border-warning", renk: "text-warning", metin: "Durdu" },
} satisfies Record<AdimHali, unknown>;

const ITIRAZ_GORUNUMU = {
  simge: TriangleAlert,
  cizgi: "border-destructive",
  renk: "text-destructive",
  metin: "İtirazda: sipariş durdu",
};

/** Siparişin adımları: telefonda dikey, geniş ekranda yatay. Tek adım çubuğu budur. */
export function AdimCubugu({
  adimlar,
  tur,
  kimde,
  itirazda = false,
}: {
  adimlar: readonly Adim[];
  tur: MetinBaglami["tur"];
  /** Şimdiki adımın yanında yazar: "sıra sizde". */
  kimde?: string;
  /** Sipariş itiraz yüzünden mi durdu? Durduğu adım ayrıca işaretlenir. */
  itirazda?: boolean;
}) {
  return (
    <ol aria-label="Sipariş adımları" className="flex flex-col lg:flex-row lg:gap-2">
      {adimlar.map(({ durum, hal }) => {
        const { simge: Simge, cizgi, renk, metin } =
          hal === "durdu" && itirazda ? ITIRAZ_GORUNUMU : GORUNUM[hal];
        return (
          <li
            key={durum}
            aria-current={hal === "simdi" ? "step" : undefined}
            className={cn(
              "flex min-w-0 gap-3 border-l-2 py-2 pl-3 lg:flex-1 lg:flex-col lg:gap-2 lg:border-t-2 lg:border-l-0 lg:py-3 lg:pl-0",
              cizgi,
            )}
          >
            <Simge aria-hidden className={cn("mt-0.5 size-5 shrink-0 lg:mt-0", renk)} />
            <span className="flex min-w-0 flex-col">
              <span className={cn("lg:text-sm", (hal === "simdi" || hal === "durdu") && "font-semibold")}>
                {adimAdi(durum, tur)}
              </span>
              <span className={cn("text-sm", renk)}>
                {metin}
                {hal === "simdi" && kimde && `, ${kimde}`}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
