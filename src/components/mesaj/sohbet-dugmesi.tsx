"use client";

import { IslemFormu } from "@/components/ortak/islem-formu";
import { sohbetAc } from "@/lib/mesaj/islemler";
import { sohbetAcSemasi } from "@/lib/mesaj/sema";

/** Teklifin sohbetini açar; daha önce açıldıysa ona gider. */
export function SohbetDugmesi({ teklifId, kime }: { teklifId: string; kime: string }) {
  return (
    <IslemFormu
      islem={sohbetAc}
      sema={sohbetAcSemasi}
      dugmeTuru="outline"
      gonder={
        <>
          Mesaj yaz<span className="sr-only">: {kime}</span>
        </>
      }
      gonderiliyor="Açılıyor…"
    >
      <input type="hidden" name="teklif_id" value={teklifId} />
    </IslemFormu>
  );
}
