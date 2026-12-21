"use client";

import { useRef, useState } from "react";
import { MetinAlani } from "@/components/ortak/alan";
import { Bilgi } from "@/components/ortak/bilgi";
import { Button } from "@/components/ui/button";
import { aciklamayaYaz, yanitlariYaz } from "@/lib/ai/forma";
import { talepIstegiSemasi, talepOnerisiSemasi, type TalepOnerisi } from "@/lib/ai/sema";
import { sayiYaz, tarihYaz } from "@/lib/bicim";
import { alanOku, alanYaz } from "./form-alani";
import { OneriKutusu } from "./oneri-kutusu";
import { useOneri } from "./use-oneri";

/** Açıklamadaki serbest metni form alanlarına çeviren öneri. */
export function TalepOnerisiKutusu({
  kalan,
  kalanDegisti,
}: {
  kalan: number | null;
  kalanDegisti: (kalan: number) => void;
}) {
  const kap = useRef<HTMLDivElement>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const { durum, iste, iptal, hataGoster, temizle } = useOneri({
    adres: "/api/ai/talep",
    sema: talepOnerisiSemasi,
    kalanDegisti,
  });

  function baslat() {
    setBilgi(null);
    const girdi = talepIstegiSemasi.safeParse({ aciklama: alanOku(kap.current, "aciklama") });
    if (girdi.success) void iste(girdi.data);
    else hataGoster(girdi.error.issues[0].message);
  }

  function aktar({ urun, adet, teslim_tarihi, malzeme, olcu }: TalepOnerisi) {
    if (urun) alanYaz(kap.current, "baslik", urun);
    if (adet) alanYaz(kap.current, "adet", String(adet));
    if (teslim_tarihi) alanYaz(kap.current, "son_tarih", teslim_tarihi);
    const aciklama = aciklamayaYaz(alanOku(kap.current, "aciklama"), { malzeme, olcu });
    alanYaz(kap.current, "aciklama", aciklama)?.focus();
    temizle();
    setBilgi("Öneri forma aktarıldı. Yayınlamadan önce alanları gözden geçirin.");
  }

  function yanitla(sorular: string[]) {
    const alanlar = kap.current!.querySelectorAll<HTMLInputElement>('input[name="oneri_yanit"]');
    const yanitlar = sorular.map((soru, sira) => ({ soru, yanit: alanlar[sira]?.value ?? "" }));
    if (!yanitlar.some(({ yanit }) => yanit.trim())) {
      alanlar[0]?.focus();
      return;
    }
    alanYaz(kap.current, "aciklama", yanitlariYaz(alanOku(kap.current, "aciklama"), yanitlar));
    baslat();
  }

  return (
    <div ref={kap}>
      <OneriKutusu
        baslik="Yapay zekâ ile düzenle (isteğe bağlı)"
        aciklama="Ürününüzü yukarıya kendi sözlerinizle yazın; başlık, ölçü, malzeme, adet ve tarih için öneri alın. Açıklamanız yapay zekâ servisine gönderilir; telefon, IBAN ve vergi numarası gizlenir."
        dugme="Öneri al"
        durum={durum}
        kalan={kalan}
        iste={baslat}
        iptal={iptal}
        bilgi={bilgi}
      >
        {(veri) => (
          <>
            <dl className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["Ürün", veri.urun],
                  ["Ölçü", veri.olcu],
                  ["Malzeme", veri.malzeme],
                  ["Adet", veri.adet && sayiYaz(veri.adet)],
                  ["Teslim tarihi", veri.teslim_tarihi && tarihYaz(veri.teslim_tarihi)],
                ] as const
              ).map(([ad, deger]) => (
                <Bilgi key={ad} ad={ad}>
                  {deger || <span className="text-muted-foreground">Metinde yok</span>}
                </Bilgi>
              ))}
            </dl>
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-fit"
                onClick={() => aktar(veri)}
              >
                Forma aktar
              </Button>
              <p className="text-sm text-muted-foreground">
                Bulunan değerler ilgili alanların üzerine yazılır; malzeme ve ölçü açıklamaya eklenir.
              </p>
            </div>
            {veri.sorular.length > 0 && (
              <div
                className="flex flex-col gap-4 border-t pt-4"
                onKeyDown={(olay) => {
                  // Enter, ilanı yayınlamak yerine yanıtları göndersin.
                  if (olay.key === "Enter" && olay.target instanceof HTMLInputElement) {
                    olay.preventDefault();
                    yanitla(veri.sorular);
                  }
                }}
              >
                <p>Üreticiler şunları da bilmek isteyebilir:</p>
                {veri.sorular.map((soru, sira) => (
                  <MetinAlani
                    key={`${sira}-${soru}`}
                    ad="oneri_yanit"
                    hataAdi={`oneri_yanit.${sira}`}
                    etiket={soru}
                    istegeBagli
                    maxLength={300}
                    autoComplete="off"
                  />
                ))}
                <Button
                  type="button"
                  variant="outline"
                  className="h-auto min-h-11 w-full whitespace-normal sm:w-fit"
                  onClick={() => yanitla(veri.sorular)}
                >
                  Yanıtları açıklamaya ekle ve yeniden öner
                </Button>
              </div>
            )}
          </>
        )}
      </OneriKutusu>
    </div>
  );
}
