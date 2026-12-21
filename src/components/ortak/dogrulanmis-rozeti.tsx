import { BadgeCheck } from "lucide-react";

/** Doğrulanmış firma işareti. Her ekranda bu bileşen kullanılır. */
export function DogrulanmisRozeti() {
  return (
    <span className="inline-flex w-fit items-center gap-1 rounded-md border border-success px-2 py-1 text-sm font-medium text-success">
      <BadgeCheck aria-hidden className="size-4" />
      Doğrulanmış
    </span>
  );
}
