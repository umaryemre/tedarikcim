import type { ReactNode } from "react";

/** Ayrıntı sayfasındaki `<dl>` listesinin tek satırı. */
export function Bilgi({ ad, children }: { ad: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{ad}</dt>
      <dd className="font-medium break-words">{children}</dd>
    </div>
  );
}
