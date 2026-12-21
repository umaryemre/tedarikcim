import type { ReactNode } from "react";

export function SayfaBasligi({ baslik, children }: { baslik: string; children?: ReactNode }) {
  return (
    <div className="flex max-w-2xl flex-col gap-2">
      <h1 className="text-2xl font-semibold text-balance">{baslik}</h1>
      {children && <p className="text-muted-foreground">{children}</p>}
    </div>
  );
}
