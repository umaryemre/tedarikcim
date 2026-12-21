"use client";

import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { MetinAlani } from "@/components/ortak/alan";
import { Button } from "@/components/ui/button";
import { tutarYaz } from "@/lib/bicim";
import { EN_COK_KADEME, type Kademe } from "@/lib/stok/kurallar";

/**
 * Fiyat kademeleri. İlk satır en az sipariş adedi ve fiyatıdır, çıkarılamaz.
 * Her kademe bir sonrakine kadar geçerlidir; bitiş adedi sorulmaz.
 */
export function KademeListesi({ mevcut = [] }: { mevcut?: readonly Kademe[] }) {
  const [satirlar, setSatirlar] = useState<{ anahtar: string; kademe?: Kademe }[]>(() => [
    { anahtar: "ilk", kademe: mevcut[0] },
    ...mevcut.slice(1).map((kademe) => ({ anahtar: `adet-${kademe.en_az_adet}`, kademe })),
  ]);
  const sayac = useRef(0);

  function ekle() {
    sayac.current += 1;
    const anahtar = `yeni-${sayac.current}`;
    setSatirlar((onceki) => [...onceki, { anahtar }]);
  }

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-4">
        {satirlar.map(({ anahtar, kademe }, sira) => (
          <li key={anahtar} className="flex flex-col gap-4 rounded-md border p-4">
            {sira > 0 && (
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">{sira + 1}. kademe</h3>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setSatirlar((onceki) => onceki.filter((satir) => satir.anahtar !== anahtar))
                  }
                >
                  <Trash2 aria-hidden />
                  Çıkar
                  <span className="sr-only">: {sira + 1}. kademe</span>
                </Button>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <MetinAlani
                ad="kademe_adet"
                hataAdi={`kademe_adet.${sira}`}
                etiket={sira === 0 ? "En az sipariş adedi" : "Şu adetten başlayarak"}
                inputMode="numeric"
                maxLength={12}
                autoComplete="off"
                defaultValue={kademe?.en_az_adet}
              />
              <MetinAlani
                ad="kademe_fiyat"
                hataAdi={`kademe_fiyat.${sira}`}
                etiket="Birim fiyat (₺)"
                inputMode="decimal"
                maxLength={16}
                autoComplete="off"
                placeholder="42,50"
                defaultValue={kademe && tutarYaz(kademe.birim_fiyat_kurus)}
              />
            </div>
          </li>
        ))}
      </ol>
      {satirlar.length < EN_COK_KADEME && (
        <Button type="button" variant="outline" onClick={ekle} className="w-full sm:w-fit">
          <Plus aria-hidden />
          Kademe ekle
        </Button>
      )}
    </div>
  );
}
