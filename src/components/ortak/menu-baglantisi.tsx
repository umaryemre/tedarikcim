"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";

export function MenuBaglantisi({
  yol,
  ad,
  tam = false,
}: {
  yol: string;
  ad: string;
  /** Alt sayfalarda etkin görünmez. */
  tam?: boolean;
}) {
  const simdiki = usePathname();
  const etkin = simdiki === yol || (!tam && simdiki.startsWith(`${yol}/`));
  const baglanti = useRef<HTMLAnchorElement>(null);

  // Telefonda menü yana kayar; etkin sayfa sağda kalınca görünür alana getirilir.
  // Yalnızca menü kendi içinde kaydırılır, sayfa yerinden oynamaz.
  useEffect(() => {
    const oge = baglanti.current;
    let kap = oge?.parentElement ?? null;
    while (kap && getComputedStyle(kap).overflowX !== "auto" && getComputedStyle(kap).overflowX !== "scroll") {
      kap = kap.parentElement;
    }
    if (!etkin || !oge || !kap || kap.scrollWidth <= kap.clientWidth) return;
    const ogeKutusu = oge.getBoundingClientRect();
    const kapKutusu = kap.getBoundingClientRect();
    if (ogeKutusu.right > kapKutusu.right) kap.scrollLeft += ogeKutusu.right - kapKutusu.right;
    else if (ogeKutusu.left < kapKutusu.left) kap.scrollLeft -= kapKutusu.left - ogeKutusu.left;
  }, [etkin]);

  return (
    <Link
      ref={baglanti}
      href={yol}
      aria-current={etkin ? "page" : undefined}
      className={cn(
        "relative inline-flex min-h-11 shrink-0 items-center rounded-md px-3 text-sm font-medium text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        etkin && "text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-1 after:rounded-t-sm after:bg-primary",
      )}
    >
      {ad}
    </Link>
  );
}
