"use client";

import { UzunMetinAlani } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import { EN_COK_ACIKLAMA } from "@/lib/anlasma/kurallar";
import { itirazYanitla } from "@/lib/itiraz/islemler";
import { yanitSemasi } from "@/lib/itiraz/sema";
import { EkAlani } from "./ek-alani";

/** Karşı tarafın itiraza yanıtı; bir kez yazılır. */
export function YanitFormu({ itirazId }: { itirazId: string }) {
  return (
    <IslemFormu
      islem={itirazYanitla}
      sema={yanitSemasi}
      gonder="Yanıtı gönder"
      gonderiliyor="Gönderiliyor…"
      onay={() => ({
        soru: "Yanıt gönderilsin mi?",
        sonuc: "Yanıtınızı karşı taraf ve yönetici görür. Bir kez yazılır, sonradan değiştirilemez.",
        onayla: "Evet, gönder",
      })}
    >
      <input type="hidden" name="itiraz_id" value={itirazId} />
      <UzunMetinAlani
        ad="yanit"
        etiket="Yanıtınız"
        rows={4}
        maxLength={EN_COK_ACIKLAMA}
        yardim="Yönetici karar verirken yanıtınızı okur. Bir kez yazılır."
      />
      <EkAlani />
    </IslemFormu>
  );
}
