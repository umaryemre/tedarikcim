import Link from "next/link";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GONDERI_TURU_ETIKETI } from "@/lib/etiketler";
import { BOS_FILTRE, filtreAdresi, type AkisFiltresi } from "@/lib/gonderi/filtre";

/** Uygulanan filtreler; her biri tek dokunuşla kaldırılır. */
export function EtkinFiltreler({
  filtre,
  kategoriAdi,
}: {
  filtre: AkisFiltresi;
  kategoriAdi?: string;
}) {
  const etkinler = [
    filtre.ara && { ad: `Arama: ${filtre.ara}`, kaldir: { ara: "" } },
    filtre.tur && { ad: GONDERI_TURU_ETIKETI[filtre.tur], kaldir: { tur: "" as const } },
    filtre.kategori && { ad: kategoriAdi ?? filtre.kategori, kaldir: { kategori: "" } },
    filtre.dogrulanmis && { ad: "Doğrulanmış firmalar", kaldir: { dogrulanmis: false } },
  ].filter((etkin) => !!etkin);
  if (etkinler.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ul aria-label="Etkin filtreler" className="contents">
        {etkinler.map(({ ad, kaldir }) => (
          <li key={ad} className="max-w-full">
            <Button asChild variant="secondary" className="h-auto min-h-11 max-w-full whitespace-normal">
              <Link href={filtreAdresi({ ...filtre, ...kaldir })}>
                <span className="min-w-0 wrap-anywhere">{ad}</span>
                <X aria-hidden />
                <span className="sr-only">filtresini kaldır</span>
              </Link>
            </Button>
          </li>
        ))}
      </ul>
      <Button asChild variant="ghost">
        <Link href={filtreAdresi(BOS_FILTRE)}>Tümünü temizle</Link>
      </Button>
    </div>
  );
}
