import { cn } from "cn";

/** Site işareti: iki taraftan gelen kolların tek gövdede buluştuğu T. `icon.svg` ile aynı çizimdir. */
export function MarkaIsareti({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 32 32" className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="7" className="fill-vurgu" />
      <path d="M7 8h8v16h-3.5v-11.5H7z" className="fill-vurgu-foreground" />
      <path d="M17 8h8v4.5h-4.5V24H17z" className="fill-vurgu-foreground" />
    </svg>
  );
}

export const MARKA_BAGLANTISI =
  "inline-flex min-h-11 items-center gap-2 rounded-md text-xl font-bold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
