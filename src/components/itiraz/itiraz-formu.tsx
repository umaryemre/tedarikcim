"use client";

import { SecimAlani, UzunMetinAlani } from "@/components/ortak/alan";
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
import { EN_COK_ACIKLAMA } from "@/lib/anlasma/kurallar";
import type { EylemMetni } from "@/lib/anlasma/metin";
import { ITIRAZ_NEDENI_ETIKETI } from "@/lib/etiketler";
import { itirazAc } from "@/lib/itiraz/islemler";
import { NEDENLER } from "@/lib/itiraz/kurallar";
import { itirazSemasi } from "@/lib/itiraz/sema";
import { EkAlani } from "./ek-alani";

/** İtiraz penceresi: siparişin duracağını formdan önce yazar. */
export function ItirazFormu({
  anlasmaId,
  surum,
  metin,
}: {
  anlasmaId: string;
  surum: string;
  metin: EylemMetni;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="w-full sm:w-fit">
          {metin.dugme}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{metin.soru}</AlertDialogTitle>
          <AlertDialogDescription>{metin.sonuc}</AlertDialogDescription>
        </AlertDialogHeader>
        <IslemFormu
          islem={itirazAc}
          sema={itirazSemasi}
          gonder={metin.onayla}
          gonderiliyor="Kaydediliyor…"
          dugmeTuru="destructive"
        >
          <input type="hidden" name="anlasma_id" value={anlasmaId} />
          <input type="hidden" name="surum" value={surum} />
          <SecimAlani
            ad="neden"
            etiket="İtiraz nedeni"
            secenekler={NEDENLER.map((deger) => ({ deger, etiket: ITIRAZ_NEDENI_ETIKETI[deger] }))}
          />
          <UzunMetinAlani
            ad="aciklama"
            etiket={metin.aciklama!}
            rows={4}
            maxLength={EN_COK_ACIKLAMA}
            yardim="Tarihleri ve miktarları yazın; sonradan değiştirilemez."
          />
          <EkAlani />
        </IslemFormu>
        <AlertDialogCancel>Vazgeç</AlertDialogCancel>
      </AlertDialogContent>
    </AlertDialog>
  );
}
