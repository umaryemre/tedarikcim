"use client";

import { useActionState } from "react";
import { cn } from "cn";
import { zamanYaz } from "@/lib/bicim";
import { bildirimiAc } from "@/lib/bildirim/islemler";
import type { ListedekiBildirim } from "@/lib/bildirim/liste";
import { bildirimAyrintisi, bildirimMetni } from "@/lib/bildirim/metin";

/** Basınca bildirim okundu olur ve ilgili kayıt açılır. */
export function BildirimSatiri({ bildirim }: { bildirim: ListedekiBildirim }) {
  const [sonuc, ac, bekliyor] = useActionState(bildirimiAc, null);
  const { id, tur, baslik, govde, okundu, olusturulma } = bildirim;
  const ayrinti = bildirimAyrintisi(tur, govde);
  return (
    <form action={ac}>
      <input type="hidden" name="bildirim_id" value={id} />
      <button
        type="submit"
        disabled={bekliyor}
        className={cn(
          "flex w-full cursor-pointer flex-col gap-1 rounded-lg border bg-card p-4 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
          !okundu && "border-primary",
        )}
      >
        <span className="flex flex-wrap items-center justify-between gap-2">
          <span className={cn(!okundu && "font-semibold")}>{bildirimMetni(tur)}</span>
          {!okundu && <span className="text-sm font-medium text-primary">Okunmadı</span>}
        </span>
        <span className="wrap-anywhere">{baslik}</span>
        {ayrinti && (
          <span className="line-clamp-2 text-muted-foreground wrap-anywhere">{ayrinti}</span>
        )}
        <time dateTime={olusturulma} className="text-sm text-muted-foreground">
          {bekliyor ? "Açılıyor…" : zamanYaz(olusturulma)}
        </time>
      </button>
      {sonuc && !sonuc.tamam && (
        <p role="alert" className="pt-2 text-sm text-destructive">
          {sonuc.hata}
        </p>
      )}
    </form>
  );
}
