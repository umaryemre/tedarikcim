"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CircleAlert, Sparkles } from "lucide-react";
import { Rozet } from "@/components/ortak/rozet";
import { Button } from "@/components/ui/button";
import { KOTA_DOLDU } from "@/lib/ai/sema";
import type { OneriDurumu } from "./use-oneri";

export function OneriRozeti() {
  return (
    <Rozet simge={Sparkles} className="text-muted-foreground">
      Öneri
    </Rozet>
  );
}

/**
 * Yapay zekâ önerisinin ortak kutusu: istek ve iptal düğmesi, akan satırlar, hata,
 * kota ve hazır öneri. Formun içinde durur; hiçbir düğmesi formu göndermez.
 */
export function OneriKutusu<T>({
  baslik,
  aciklama,
  dugme,
  durum,
  kalan,
  iste,
  iptal,
  bilgi,
  children,
}: {
  baslik: string;
  aciklama: string;
  dugme: string;
  durum: OneriDurumu<T>;
  kalan: number | null;
  iste: () => void;
  iptal: () => void;
  /** Öneri aktarıldıktan sonra gösterilen ileti. */
  bilgi?: string | null;
  /** Hazır önerinin görünümü. */
  children: (veri: T) => ReactNode;
}) {
  const anaDugme = useRef<HTMLButtonElement>(null);
  const bekliyor = durum.ad === "bekliyor";
  const oncekiBekliyor = useRef(false);

  // "İptal" düğmesi kaybolunca klavye odağı sayfanın başına dönmesin.
  useEffect(() => {
    if (oncekiBekliyor.current && !bekliyor && document.activeElement === document.body) {
      anaDugme.current?.focus({ preventScroll: true });
    }
    oncekiBekliyor.current = bekliyor;
  }, [bekliyor]);

  const kotaDoldu = kalan === 0;
  return (
    <section aria-label={baslik} className="flex flex-col gap-4 rounded-md border p-4">
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold">{baslik}</h3>
        <p className="text-sm text-muted-foreground">{aciklama}</p>
      </div>

      {(!kotaDoldu || bekliyor) && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            ref={anaDugme}
            type="button"
            variant="outline"
            aria-disabled={bekliyor}
            className="aria-disabled:opacity-50"
            onClick={() => !bekliyor && iste()}
          >
            <Sparkles aria-hidden />
            {bekliyor ? "Hazırlanıyor…" : dugme}
          </Button>
          {bekliyor && (
            <Button type="button" variant="ghost" onClick={iptal}>
              İptal
            </Button>
          )}
          {!bekliyor && kalan !== null && (
            <span className="text-sm text-muted-foreground">Bugün {kalan} öneri hakkınız var.</span>
          )}
        </div>
      )}

      {/* Bölge hep sayfadadır; yalnızca tamamlanan satır eklenir, okuyucu metni bölünmüş duymaz. */}
      <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
        {bekliyor && (
          <>
            <p className="text-muted-foreground">Öneri hazırlanıyor.</p>
            {durum.satirlar.length > 0 && (
              <ul className="flex flex-col gap-1">
                {durum.satirlar.map((satir, sira) => (
                  <li key={sira} className="break-words">
                    {satir}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        {durum.ad === "hazir" && (
          <p>Öneri hazır. Yapay zekâ yanılabilir; kullanmadan önce gözden geçirin.</p>
        )}
        {durum.ad === "iptal" && <p>Öneri iptal edildi. Yazdıklarınız duruyor.</p>}
        {durum.ad === "hata" && (
          <p className="flex gap-2 text-destructive">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            {durum.hata}
          </p>
        )}
        {durum.ad === "bos" && bilgi && <p>{bilgi}</p>}
        {kotaDoldu && !bekliyor && <p>{KOTA_DOLDU}</p>}
      </div>

      {durum.ad === "hazir" && (
        <div className="flex flex-col gap-4">
          <OneriRozeti />
          {children(durum.veri)}
        </div>
      )}
    </section>
  );
}
