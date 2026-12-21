"use client";

import { UzunMetinAlani } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { anlasmayiIlerlet } from "@/lib/anlasma/islemler";
import { EN_COK_ACIKLAMA, type Eylem } from "@/lib/anlasma/kurallar";
import type { EylemMetni } from "@/lib/anlasma/metin";
import { gecisSemasi } from "@/lib/anlasma/sema";

/** Siparişin tek adımı. Adımlar geri alınamadığı için hepsi onay penceresinden geçer. */
export function GecisDugmesi({
  anlasmaId,
  surum,
  eylem,
  metin,
  gerekceli,
  tur = "outline",
}: {
  anlasmaId: string;
  surum: string;
  eylem: Eylem;
  metin: EylemMetni;
  /** Açıklama zorunlu mu? */
  gerekceli: boolean;
  tur?: "default" | "outline" | "ghost";
}) {
  const durdurur = eylem === "iptal" || eylem === "itiraz";
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant={tur} className="w-full sm:w-fit">
          {metin.dugme}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{metin.soru}</AlertDialogTitle>
          <AlertDialogDescription>{metin.sonuc}</AlertDialogDescription>
        </AlertDialogHeader>
        <IslemFormu
          islem={anlasmayiIlerlet}
          sema={gecisSemasi}
          gonder={metin.onayla}
          gonderiliyor="Kaydediliyor…"
          dugmeTuru={durdurur ? "destructive" : "default"}
        >
          <input type="hidden" name="anlasma_id" value={anlasmaId} />
          <input type="hidden" name="surum" value={surum} />
          <input type="hidden" name="eylem" value={eylem} />
          {metin.aciklama && (
            <UzunMetinAlani
              ad="aciklama"
              etiket={metin.aciklama}
              istegeBagli={!gerekceli}
              rows={4}
              maxLength={EN_COK_ACIKLAMA}
              yardim="Karşı taraf bu metni görür; sonradan değiştirilemez."
            />
          )}
        </IslemFormu>
        <AlertDialogCancel>Vazgeç</AlertDialogCancel>
      </AlertDialogContent>
    </AlertDialog>
  );
}
