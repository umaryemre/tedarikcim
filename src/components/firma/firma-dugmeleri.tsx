"use client";

import { IslemFormu } from "@/components/ortak/islem-formu";
import { firmaSohbetiAc, teklifIste } from "@/lib/firma/islemler";
import { firmaSohbetiSemasi, teklifIsteSemasi } from "@/lib/firma/sema";

/** Firmayla doğrudan sohbeti açar; daha önce açıldıysa ona gider. */
export function MesajGonderDugmesi({ firmaId }: { firmaId: string }) {
  return (
    <IslemFormu
      islem={firmaSohbetiAc}
      sema={firmaSohbetiSemasi}
      dugmeTuru="outline"
      gonder="Mesaj gönder"
      gonderiliyor="Açılıyor…"
    >
      <input type="hidden" name="firma_id" value={firmaId} />
    </IslemFormu>
  );
}

/** Açık bir talep için firmadan teklif ister. */
export function TeklifIsteDugmesi({
  firmaId,
  gonderiId,
  baslik,
}: {
  firmaId: string;
  gonderiId: string;
  baslik: string;
}) {
  return (
    <IslemFormu
      islem={teklifIste}
      sema={teklifIsteSemasi}
      dugmeTuru="outline"
      gonder={
        <>
          Bu talep için iste<span className="sr-only">: {baslik}</span>
        </>
      }
      gonderiliyor="İsteniyor…"
    >
      <input type="hidden" name="firma_id" value={firmaId} />
      <input type="hidden" name="gonderi_id" value={gonderiId} />
    </IslemFormu>
  );
}
