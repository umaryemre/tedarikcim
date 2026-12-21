"use client";

import { useId, useState } from "react";
import { Star } from "lucide-react";
import { cn } from "cn";
import { useAlanHatasi } from "@/components/ortak/islem-formu";

const PUANLAR = [1, 2, 3, 4, 5] as const;

/**
 * Yıldızla 1–5 arası puan. Yıldızlar seçenek düğmesidir: ok tuşlarıyla değişir,
 * ekran okuyucu "4 yıldız" diye okur. Seçilen puan sayı olarak da yazılır.
 */
export function YildizSecimi({ ad, etiket }: { ad: string; etiket: string }) {
  const id = useId();
  const [secilen, setSecilen] = useState(0);
  // Tek hata puanın seçilmemesidir; seçilince ileti kalkar.
  const alanHatasi = useAlanHatasi(ad);
  const hata = secilen ? undefined : alanHatasi;
  return (
    <fieldset
      role="radiogroup"
      aria-invalid={Boolean(hata)}
      aria-describedby={hata && `${id}-hata`}
      className="flex flex-col gap-2"
    >
      <legend className="mb-2 text-sm font-medium">{etiket}</legend>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex">
          {PUANLAR.map((puan) => (
            <label
              key={puan}
              className="flex size-11 cursor-pointer items-center justify-center rounded-md has-focus-visible:ring-2 has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                name={ad}
                value={puan}
                required
                checked={secilen === puan}
                onChange={() => setSecilen(puan)}
                aria-label={`${puan} yıldız`}
                className="sr-only"
              />
              <Star
                aria-hidden
                className={cn(
                  "size-7",
                  puan <= secilen ? "fill-warning text-warning" : "text-muted-foreground",
                )}
              />
            </label>
          ))}
        </div>
        <span aria-hidden className="text-sm tabular-nums text-muted-foreground">
          {secilen || "–"} / 5
        </span>
      </div>
      {hata && (
        <p id={`${id}-hata`} className="text-sm text-destructive">
          {hata}
        </p>
      )}
    </fieldset>
  );
}
