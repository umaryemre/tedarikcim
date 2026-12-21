"use client";

import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { MetinAlani, UzunMetinAlani } from "@/components/ortak/alan";
import { Button } from "@/components/ui/button";
import { EN_COK_PARCA } from "@/lib/gonderi/kurallar";

export type Parca = { id: string; ad: string; aciklama: string | null; adet: number };

/** Üretim talebinin isteğe bağlı parça listesi. */
export function ParcaListesi({ mevcut = [] }: { mevcut?: readonly Parca[] }) {
  const [satirlar, setSatirlar] = useState<{ anahtar: string; parca?: Parca }[]>(() =>
    mevcut.map((parca) => ({ anahtar: parca.id, parca })),
  );
  const sayac = useRef(0);

  function ekle() {
    sayac.current += 1;
    const anahtar = `yeni-${sayac.current}`;
    setSatirlar((onceki) => [...onceki, { anahtar }]);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground">
        Ürün birden fazla parçadan oluşuyorsa parçaları yazın; üreticiler her parçayı ayrı görür.
        Gerekmiyorsa boş bırakın.
      </p>
      {satirlar.length > 0 && (
        <ol className="flex flex-col gap-4">
          {satirlar.map(({ anahtar, parca }, sira) => (
            <li key={anahtar} className="flex flex-col gap-4 rounded-md border p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">{sira + 1}. parça</h3>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setSatirlar((onceki) => onceki.filter((satir) => satir.anahtar !== anahtar))
                  }
                >
                  <Trash2 aria-hidden />
                  Çıkar
                  <span className="sr-only">: {sira + 1}. parça</span>
                </Button>
              </div>
              <input type="hidden" name="parca_id" value={parca?.id ?? ""} />
              <div className="grid gap-4 sm:grid-cols-2">
                <MetinAlani
                  ad="parca_ad"
                  hataAdi={`parca_ad.${sira}`}
                  etiket="Parça adı"
                  maxLength={120}
                  autoComplete="off"
                  defaultValue={parca?.ad}
                />
                <MetinAlani
                  ad="parca_adet"
                  hataAdi={`parca_adet.${sira}`}
                  etiket="Parça adedi"
                  inputMode="numeric"
                  maxLength={12}
                  autoComplete="off"
                  defaultValue={parca?.adet}
                />
              </div>
              <UzunMetinAlani
                ad="parca_aciklama"
                hataAdi={`parca_aciklama.${sira}`}
                etiket="Parça açıklaması"
                istegeBagli
                maxLength={1000}
                defaultValue={parca?.aciklama ?? ""}
              />
            </li>
          ))}
        </ol>
      )}
      {satirlar.length < EN_COK_PARCA && (
        <Button type="button" variant="outline" onClick={ekle} className="w-full sm:w-fit">
          <Plus aria-hidden />
          Parça ekle
        </Button>
      )}
    </div>
  );
}
