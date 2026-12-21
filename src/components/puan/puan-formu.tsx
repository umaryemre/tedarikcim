"use client";

import { UzunMetinAlani } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import type { Taraf } from "@/lib/anlasma/kurallar";
import { puanVer } from "@/lib/puan/islemler";
import { EN_COK_YORUM, OLCUT_ETIKETI, TARAF_OLCUTLERI } from "@/lib/puan/kurallar";
import { PUAN_SEMALARI } from "@/lib/puan/sema";
import { YildizSecimi } from "./yildiz-secimi";

/** Karşı tarafın puanı. Değiştirilemediği için onay penceresinden geçer. */
export function PuanFormu({ anlasmaId, ben }: { anlasmaId: string; ben: Taraf }) {
  return (
    <IslemFormu
      islem={puanVer}
      sema={PUAN_SEMALARI[ben]}
      gonder="Puanı gönder"
      gonderiliyor="Gönderiliyor…"
      onay={() => ({
        soru: "Puan gönderilsin mi?",
        sonuc: "Verdiğiniz puan ve yorum sonradan değiştirilemez.",
        onayla: "Evet, gönder",
      })}
    >
      <input type="hidden" name="anlasma_id" value={anlasmaId} />
      <div className="grid gap-6 sm:grid-cols-2">
        {TARAF_OLCUTLERI[ben].map((olcut) => (
          <YildizSecimi key={olcut} ad={olcut} etiket={OLCUT_ETIKETI[olcut]} />
        ))}
      </div>
      <UzunMetinAlani
        ad="yorum"
        etiket="Yorum"
        istegeBagli
        rows={3}
        maxLength={EN_COK_YORUM}
        yardim="Firma sayfasında herkes görür. Telefon ve IBAN gizlenir."
      />
    </IslemFormu>
  );
}
