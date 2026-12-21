"use client";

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
  return (
    <Link
      href={yol}
      aria-current={etkin ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center rounded-md px-3 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        etkin && "text-primary underline underline-offset-4",
      )}
    >
      {ad}
    </Link>
  );
}
