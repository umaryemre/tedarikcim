import Link from "next/link";
import { cn } from "cn";
import { Button } from "@/components/ui/button";

/** Aynı sayfadaki listeler arasında geçiş ("Tüm ilanlar", "İlanlarım"). */
export function Sekme({ ad, yol, etkin }: { ad: string; yol: string; etkin: boolean }) {
  return (
    <Link
      href={yol}
      aria-current={etkin ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center rounded-md border bg-card px-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        etkin && "border-primary bg-primary-zemin text-primary hover:bg-primary-zemin",
      )}
    >
      {ad}
    </Link>
  );
}

/** İmleçli listenin sayfa bağlantıları; `ad` listelenen şeydir ("ilanlar"). */
export function Sayfalar({
  ad,
  basYolu,
  sonrakiYol,
}: {
  ad: string;
  /** İlk sayfada verilmez. */
  basYolu?: string | null;
  /** Son sayfada verilmez. */
  sonrakiYol?: string | null;
}) {
  if (!basYolu && !sonrakiYol) return null;
  return (
    <nav aria-label="Sayfalar" className="flex flex-col gap-2 sm:flex-row">
      {basYolu && (
        <Button asChild variant="outline">
          <Link href={basYolu}>En yeni {ad}</Link>
        </Button>
      )}
      {sonrakiYol && (
        <Button asChild variant="outline">
          <Link href={sonrakiYol}>Daha eski {ad}</Link>
        </Button>
      )}
    </nav>
  );
}
