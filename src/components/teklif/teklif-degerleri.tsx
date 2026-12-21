import { TriangleAlert } from "lucide-react";
import { paraYaz, sayiYaz } from "@/lib/bicim";
import { eksikTutarlar, toplamMaliyet, type Maliyet } from "@/lib/teklif/kurallar";

export const BELIRTILMEDI = "Belirtilmedi";

/** Kalıp maliyeti: boşsa "Belirtilmedi", sıfırsa "Yok". */
export function kalipYaz(kurus: number | null): string {
  if (kurus === null) return BELIRTILMEDI;
  return kurus === 0 ? "Yok" : paraYaz(kurus);
}

export function numuneYaz(numune: boolean, ucret: number | null): string {
  if (!numune) return "Yok";
  if (ucret === null) return "Var, ücreti belirtilmedi";
  return ucret === 0 ? "Var, ücretsiz" : `Var, ${paraYaz(ucret)}`;
}

/** Toplam maliyet; belirtilmeyen tutarlar toplama girmediği için altında yazılır. */
export function ToplamMaliyet({
  teklif,
  adet,
}: {
  teklif: Maliyet & { numune: boolean };
  adet: number;
}) {
  const eksik = eksikTutarlar(teklif);
  return (
    <>
      <span className="font-semibold whitespace-nowrap tabular-nums">
        {paraYaz(toplamMaliyet(teklif, adet))}
      </span>
      {eksik.length > 0 && (
        <span className="block text-sm text-muted-foreground">{eksik.join(" ve ")} hariç</span>
      )}
    </>
  );
}

/** En az adedi talepten yüksek teklifin uyarısı. */
export function EnAzAdetUyarisi({ enAz, adet }: { enAz: number; adet: number }) {
  if (enAz <= adet) return null;
  return (
    <span className="flex items-start gap-1 text-left text-sm text-warning">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>Talepten yüksek ({sayiYaz(adet)} isteniyor)</span>
    </span>
  );
}
