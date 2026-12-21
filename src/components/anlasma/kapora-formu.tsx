"use client";

import { MetinAlani } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import { kaporaBildir } from "@/lib/anlasma/islemler";
import { kaporaSemasi } from "@/lib/anlasma/sema";
import { IZINLI_TURLER } from "@/lib/dogrulama/sema";

/** Alıcının "gönderdim" kaydı. Tutar anlaşmada sabittir, form sormaz. */
export function KaporaFormu({
  anlasmaId,
  surum,
  enErken,
  bugun,
}: {
  anlasmaId: string;
  surum: string;
  /** Anlaşma günü; kapora ondan önce gönderilmiş olamaz. */
  enErken: string;
  bugun: string;
}) {
  return (
    <IslemFormu
      islem={kaporaBildir}
      sema={kaporaSemasi}
      gonder="Kaporayı gönderdim"
      gonderiliyor="Kaydediliyor…"
    >
      <input type="hidden" name="anlasma_id" value={anlasmaId} />
      <input type="hidden" name="surum" value={surum} />
      <MetinAlani
        ad="gonderim_tarihi"
        etiket="Gönderim tarihi"
        type="date"
        min={enErken}
        max={bugun}
        defaultValue={bugun}
      />
      <MetinAlani
        ad="dekont"
        etiket="Dekont"
        istegeBagli
        type="file"
        accept={IZINLI_TURLER.join(",")}
        yardim="PDF, JPG ya da PNG; en fazla 5 MB. Yalnızca siz ve firma görür; itiraz açılırsa yönetici de görür. Anlaşmazlıkta kanıt olacağı için eklemenizi öneririz."
      />
    </IslemFormu>
  );
}
