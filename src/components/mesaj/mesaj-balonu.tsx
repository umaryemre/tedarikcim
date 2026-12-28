import type { ReactNode } from "react";
import { EyeOff } from "lucide-react";
import { cn } from "cn";
import { zamanYaz } from "@/lib/bicim";
import { gizlenmisMi } from "@/lib/mesaj/maskeleme";

/** Kendi mesajı sağda ve dolgulu, karşı tarafınki solda ve çerçeveli; gönderen hep yazılır. */
export function MesajBalonu({
  benim,
  gonderen,
  icerik,
  zaman,
  children,
}: {
  benim: boolean;
  gonderen: string;
  icerik: string;
  /** Gönderilmekte olan mesajda yoktur. */
  zaman?: string;
  children?: ReactNode;
}) {
  return (
    <li className={cn("flex", benim ? "justify-end pl-8" : "justify-start pr-8")}>
      <div
        className={cn(
          "flex max-w-xl min-w-0 flex-col gap-1 rounded-lg border px-4 py-2",
          benim ? "border-primary bg-primary-zemin" : "bg-card",
        )}
      >
        <p className="flex flex-wrap gap-x-2 text-sm">
          <span className="font-semibold wrap-anywhere">{gonderen}</span>
          {zaman && (
            <time dateTime={zaman} className="text-muted-foreground">
              {zamanYaz(zaman)}
            </time>
          )}
        </p>
        <p className="whitespace-pre-line wrap-anywhere">{icerik}</p>
        {zaman && gizlenmisMi(icerik) && (
          <p className="flex gap-1 text-sm text-muted-foreground">
            <EyeOff aria-hidden className="mt-0.5 size-4 shrink-0" />
            Telefon ve IBAN, anlaşma yapılana kadar gizlenir.
          </p>
        )}
        {children}
      </div>
    </li>
  );
}
