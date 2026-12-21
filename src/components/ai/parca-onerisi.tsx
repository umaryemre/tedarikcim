"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { parcaAciklamasi } from "@/lib/ai/forma";
import { parcaIstegiSemasi, parcaOnerisiSemasi, type ParcaOnerisi } from "@/lib/ai/sema";
import { sayiYaz } from "@/lib/bicim";
import { adetAlani } from "@/lib/gonderi/sema";
import { alanOku } from "./form-alani";
import { OneriKutusu } from "./oneri-kutusu";
import { useOneri } from "./use-oneri";

export type OnerilenParca = { ad: string; adet: number; aciklama: string };

/** Ürünü üretilebilir parçalara ayıran öneri; onaylanınca parça listesine eklenir. */
export function ParcaOnerisiKutusu({
  kalan,
  kalanDegisti,
  ekle,
}: {
  kalan: number | null;
  kalanDegisti: (kalan: number) => void;
  /** Parçaları listeye ekler, sığan parça sayısını döner. */
  ekle: (parcalar: OnerilenParca[]) => number;
}) {
  const kap = useRef<HTMLDivElement>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [adetVar, setAdetVar] = useState(true);
  const { durum, iste, iptal, hataGoster, temizle } = useOneri({
    adres: "/api/ai/parca",
    sema: parcaOnerisiSemasi,
    kalanDegisti,
  });

  function baslat() {
    setBilgi(null);
    const adet = adetAlani("").safeParse(alanOku(kap.current, "adet"));
    setAdetVar(adet.success);
    const girdi = parcaIstegiSemasi.safeParse({
      baslik: alanOku(kap.current, "baslik"),
      aciklama: alanOku(kap.current, "aciklama"),
      adet: adet.success ? adet.data : null,
    });
    if (girdi.success) void iste(girdi.data);
    else hataGoster(girdi.error.issues[0].message);
  }

  function onayla({ parcalar }: ParcaOnerisi) {
    const eklenen = ekle(
      parcalar.map((parca) => ({ ad: parca.ad, adet: parca.adet, aciklama: parcaAciklamasi(parca) })),
    );
    temizle();
    setBilgi(
      eklenen === parcalar.length
        ? `${eklenen} parça listeye eklendi. Aşağıda düzenleyebilir ya da çıkarabilirsiniz.`
        : `Liste sınırı nedeniyle ${parcalar.length} parçadan ${eklenen} tanesi eklendi.`,
    );
  }

  return (
    <div ref={kap}>
      <OneriKutusu
        baslik="Parça önerisi (isteğe bağlı)"
        aciklama="Başlık ve açıklamanıza göre ürünü üretilebilir parçalara ayıran bir öneri alın. Parçalar siz onaylamadan listeye eklenmez."
        dugme="Parçalara ayır"
        durum={durum}
        kalan={kalan}
        iste={baslat}
        iptal={iptal}
        bilgi={bilgi}
      >
        {(veri) => (
          <>
            <ol className="flex flex-col gap-2">
              {veri.parcalar.map((parca, sira) => (
                <li key={sira} className="rounded-md border p-4">
                  <p className="font-medium break-words">
                    {parca.ad} · {sayiYaz(parca.adet)} adet
                  </p>
                  {(parca.malzeme || parca.uretim_yontemi) && (
                    <p className="text-sm break-words text-muted-foreground">
                      {[parca.malzeme, parca.uretim_yontemi].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </li>
              ))}
            </ol>
            {!adetVar && (
              <p className="text-sm text-muted-foreground">
                Adet alanı boş olduğu için sayılar tek ürün içindir. Adedi yazıp yeniden önerebilir
                ya da parça adetlerini listede düzeltebilirsiniz.
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={() => onayla(veri)}>
                Parçaları listeye ekle
              </Button>
              <Button type="button" variant="ghost" onClick={temizle}>
                Vazgeç
              </Button>
            </div>
          </>
        )}
      </OneriKutusu>
    </div>
  );
}
