import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

/** Bütün rozetlerin ortak gövdesi: anlam renkle birlikte simge ve metinle verilir. */
export function Rozet({
  simge: Simge,
  className,
  children,
}: {
  simge: LucideIcon;
  className?: string;
  children: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-sm bg-muted px-2 py-1 text-sm font-medium",
        className,
      )}
    >
      <Simge aria-hidden className="size-4 shrink-0" />
      {children}
    </span>
  );
}
