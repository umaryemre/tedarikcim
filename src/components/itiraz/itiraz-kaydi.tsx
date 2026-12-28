import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { AnlasmaAyrintisi } from "@/lib/anlasma/liste";
import { zamanYaz } from "@/lib/bicim";
import { ITIRAZ_NEDENI_ETIKETI, ITIRAZ_SONUCU_ETIKETI } from "@/lib/etiketler";
import type { Itiraz } from "@/lib/itiraz/liste";
import { ItirazDurumuRozeti } from "./rozetler";

function Metin({
  baslik,
  zaman,
  metin,
  ekYolu,
  ekAdi,
}: {
  baslik: string;
  zaman: string | null;
  metin: string;
  ekYolu?: string | null;
  ekAdi?: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground wrap-anywhere">
        {baslik}
        {zaman && (
          <>
            , <time dateTime={zaman}>{zamanYaz(zaman)}</time>
          </>
        )}
      </p>
      <p className="whitespace-pre-line wrap-anywhere">{metin}</p>
      {ekYolu && (
        <Button asChild variant="outline" className="w-full sm:w-fit">
          {/* Yönlendirme yanıtı verdiği için Link değil, düz bağlantı. */}
          <a href={ekYolu} target="_blank" rel="noreferrer">
            {ekAdi}
            <span className="sr-only"> (yeni sekmede)</span>
          </a>
        </Button>
      )}
    </div>
  );
}

/** İtirazın bütünü: neden, açıklama, yanıt, karar. Taraflar ve yönetici aynısını görür. */
export function ItirazKaydi({
  itiraz,
  anlasma,
  kullaniciId,
  children,
}: {
  itiraz: Itiraz;
  anlasma: Pick<AnlasmaAyrintisi, "id" | "alici_id" | "alici_ad" | "saglayici_ad">;
  /** Kendi yazdığı "Siz" diye görünür. */
  kullaniciId: string;
  /** Yanıt beklerken gösterilecek form ya da not. */
  children?: ReactNode;
}) {
  const alici = itiraz.acan_id === anlasma.alici_id;
  const acan = itiraz.acan_id === kullaniciId ? "Siz" : alici ? anlasma.alici_ad : anlasma.saglayici_ad;
  const yanitlayan = alici ? anlasma.saglayici_ad : anlasma.alici_ad;
  const ekYolu = `/anlasmalar/${anlasma.id}/itiraz-eki/${itiraz.id}`;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{ITIRAZ_NEDENI_ETIKETI[itiraz.neden]}</p>
        <ItirazDurumuRozeti durum={itiraz.durum} />
      </div>
      <Metin
        baslik={`İtirazı açan: ${acan}`}
        zaman={itiraz.olusturulma}
        metin={itiraz.gerekce}
        ekYolu={itiraz.ek_yolu && ekYolu}
        ekAdi="İtiraz ekini aç"
      />
      {itiraz.yanit ? (
        <Metin
          baslik={`Yanıt: ${yanitlayan}`}
          zaman={itiraz.yanit_zamani}
          metin={itiraz.yanit}
          ekYolu={itiraz.yanit_ek_yolu && `${ekYolu}?belge=yanit`}
          ekAdi="Yanıt ekini aç"
        />
      ) : (
        children
      )}
      {itiraz.karar && (
        <Metin
          baslik={`Yönetici kararı: ${itiraz.sonuc ? ITIRAZ_SONUCU_ETIKETI[itiraz.sonuc] : "Karar verildi"}`}
          zaman={itiraz.karar_zamani}
          metin={itiraz.karar}
        />
      )}
    </div>
  );
}
