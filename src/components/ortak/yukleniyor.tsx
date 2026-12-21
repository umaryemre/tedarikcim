import { Skeleton } from "@/components/ui/skeleton";

type YukleniyorProps = {
  /** Gelecek içeriğin yaklaşık satır sayısı; düzen kaymasını azaltır. */
  satir?: number;
  /** Ekran okuyucuya okunan metin. */
  etiket?: string;
};

export function Yukleniyor({ satir = 3, etiket = "Yükleniyor…" }: YukleniyorProps) {
  return (
    <div role="status" data-yukleniyor className="flex flex-col gap-4">
      <span className="sr-only">{etiket}</span>
      {Array.from({ length: satir }, (_, sira) => (
        <Skeleton key={sira} aria-hidden className="h-20 w-full" />
      ))}
    </div>
  );
}
