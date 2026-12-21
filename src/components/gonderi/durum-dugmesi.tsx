"use client";

import { IslemFormu } from "@/components/ortak/islem-formu";
import { ilanDurumuDegistir } from "@/lib/gonderi/islemler";
import { gonderiDurumuSemasi } from "@/lib/gonderi/sema";

/** İlanı kapatma ve yeniden açma. */
export function DurumDugmesi({ gonderiId, yayinda }: { gonderiId: string; yayinda: boolean }) {
  return (
    <IslemFormu
      islem={ilanDurumuDegistir}
      sema={gonderiDurumuSemasi}
      gonder={yayinda ? "İlanı kapat" : "Yeniden aç"}
      gonderiliyor={yayinda ? "Kapatılıyor…" : "Açılıyor…"}
      dugmeTuru="outline"
    >
      <input type="hidden" name="gonderi_id" value={gonderiId} />
      <input type="hidden" name="durum" value={yayinda ? "kapandi" : "yayinda"} />
    </IslemFormu>
  );
}
