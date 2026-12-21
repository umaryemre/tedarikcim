import { Star } from "lucide-react";
import { puanYaz, sayiYaz } from "@/lib/bicim";

/** Tek puan: yıldız simgesi ve sayı. */
export function PuanDegeri({ puan }: { puan: number }) {
  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      <Star aria-hidden className="size-4 shrink-0 fill-warning text-warning" />
      <span>{puanYaz(puan)} / 5</span>
    </span>
  );
}

/** Firmanın ortalaması ve puan sayısı; puan yoksa sıfır değil "Henüz puan yok" yazar. */
export function PuanOzeti({ ortalama, sayi }: { ortalama: number; sayi: number }) {
  if (sayi === 0) return <span className="text-muted-foreground">Henüz puan yok</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      <PuanDegeri puan={ortalama} />
      <span className="text-muted-foreground">({sayiYaz(sayi)} puan)</span>
    </span>
  );
}
