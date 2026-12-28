"use client";

import { useState } from "react";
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
import { teklifKabulEt, teklifReddet } from "@/lib/teklif/islemler";
import { EN_COK_RET_NEDENI } from "@/lib/teklif/kurallar";
import { kabulSemasi, retSemasi } from "@/lib/teklif/sema";

export type KabulOzeti = {
  satirlar: { ad: string; deger: string }[];
  /** Kabulün diğer tekliflere ve ilana etkisi. */
  sonuclar: string[];
  uyari?: string;
};

/** Alıcının kararı. Geri alınamadığı için ikisi de onay penceresinden geçer. */
export function KararDugmeleri({
  teklifId,
  surum,
  firmaAdi,
  ozet,
}: {
  teklifId: string;
  surum: string;
  firmaAdi: string;
  /** Teklif kabul edilemiyorsa verilmez; yalnızca ret kalır. */
  ozet?: KabulOzeti;
}) {
  const [acik, setAcik] = useState<"kabul" | "ret" | null>(null);
  const kimlik = <input type="hidden" name="teklif_id" value={teklifId} />;

  return (
    <div className="flex flex-wrap gap-2">
      {ozet && (
        <AlertDialog open={acik === "kabul"} onOpenChange={(ac) => setAcik(ac ? "kabul" : null)}>
          <AlertDialogTrigger asChild>
            <Button variant="outline">
              Kabul et<span className="sr-only">: {firmaAdi}</span>
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <AlertDialogHeader>
              <AlertDialogTitle>Teklif kabul edilsin mi?</AlertDialogTitle>
              <AlertDialogDescription className="wrap-anywhere">
                {firmaAdi} ile anlaşma kaydı oluşur. Bu karar geri alınamaz.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <dl className="flex flex-col gap-2 rounded-lg border bg-card p-4">
              {ozet.satirlar.map(({ ad, deger }) => (
                <div key={ad} className="flex flex-wrap justify-between gap-x-4 last:font-semibold">
                  <dt className="text-muted-foreground">{ad}</dt>
                  <dd className="ml-auto text-right wrap-anywhere tabular-nums">{deger}</dd>
                </div>
              ))}
            </dl>
            {ozet.uyari && <p className="text-warning">{ozet.uyari}</p>}
            <ul className="flex list-disc flex-col gap-2 pl-4">
              {ozet.sonuclar.map((sonuc) => (
                <li key={sonuc}>{sonuc}</li>
              ))}
            </ul>
            <IslemFormu
              islem={teklifKabulEt}
              sema={kabulSemasi}
              gonder="Evet, kabul et"
              gonderiliyor="Kabul ediliyor…"
            >
              {kimlik}
              <input type="hidden" name="surum" value={surum} />
            </IslemFormu>
            <AlertDialogCancel>Vazgeç</AlertDialogCancel>
          </AlertDialogContent>
        </AlertDialog>
      )}

      <AlertDialog open={acik === "ret"} onOpenChange={(ac) => setAcik(ac ? "ret" : null)}>
        <AlertDialogTrigger asChild>
          <Button variant="ghost">
            Reddet<span className="sr-only">: {firmaAdi}</span>
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>Teklif reddedilsin mi?</AlertDialogTitle>
            <AlertDialogDescription className="wrap-anywhere">
              {firmaAdi} teklifinin reddedildiğini görür. Bu karar geri alınamaz; firma isterse yeni
              teklif verebilir.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <IslemFormu
            islem={teklifReddet}
            sema={retSemasi}
            gonder="Teklifi reddet"
            gonderiliyor="Reddediliyor…"
            dugmeTuru="destructive"
          >
            {kimlik}
            <UzunMetinAlani
              ad="ret_nedeni"
              etiket="Ret nedeni"
              istegeBagli
              rows={3}
              maxLength={EN_COK_RET_NEDENI}
              yardim="Yazarsanız firma bu nedeni görür."
            />
          </IslemFormu>
          <AlertDialogCancel>Vazgeç</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
