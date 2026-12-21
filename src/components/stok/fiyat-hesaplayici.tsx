"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { paraYaz, sayiYaz } from "@/lib/bicim";
import { adetAlani } from "@/lib/gonderi/sema";
import { EN_COK_STOK, enAzSiparis, gecerliBirimFiyat, type Kademe } from "@/lib/stok/kurallar";

const miktarSemasi = adetAlani("Miktar yazın.", { ad: "Miktar", enCok: EN_COK_STOK });

/** Yazılan miktarda geçerli birim fiyatı ve tutarı gösterir; sipariş vermez. */
export function FiyatHesaplayici({
  kademeler,
  birim,
  stokAdedi,
}: {
  kademeler: readonly Kademe[];
  birim: string;
  stokAdedi: number;
}) {
  const id = useId();
  const enAz = enAzSiparis(kademeler);
  const [deger, setDeger] = useState(String(enAz ?? ""));

  const girdi = miktarSemasi.safeParse(deger);
  const birimFiyat = girdi.success ? gecerliBirimFiyat(kademeler, girdi.data) : null;
  const hata = !girdi.success
    ? girdi.error.issues[0].message
    : birimFiyat === null && enAz !== null
      ? `En az sipariş ${sayiYaz(enAz)} ${birim}.`
      : null;

  return (
    <div className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-miktar`}>Miktar ({birim})</Label>
        <Input
          id={`${id}-miktar`}
          inputMode="numeric"
          autoComplete="off"
          maxLength={12}
          value={deger}
          onChange={(olay) => setDeger(olay.target.value)}
          aria-invalid={Boolean(hata)}
          aria-describedby={`${id}-sonuc`}
        />
      </div>
      <div id={`${id}-sonuc`} role="status" className="flex flex-col gap-1">
        {hata ? (
          <p className="text-sm text-destructive">{hata}</p>
        ) : (
          girdi.success &&
          birimFiyat !== null && (
            <>
              <p className="flex flex-wrap justify-between gap-x-4">
                <span className="text-muted-foreground">Birim fiyat</span>
                <span className="tabular-nums">{paraYaz(birimFiyat)}</span>
              </p>
              <p className="flex flex-wrap justify-between gap-x-4 font-semibold">
                <span>Toplam</span>
                <span className="tabular-nums">{paraYaz(birimFiyat * girdi.data)}</span>
              </p>
              {girdi.data > stokAdedi && (
                <p className="text-sm text-warning">
                  Stokta {sayiYaz(stokAdedi)} {birim} var; fazlası için toptancıya danışın.
                </p>
              )}
            </>
          )
        )}
      </div>
    </div>
  );
}
