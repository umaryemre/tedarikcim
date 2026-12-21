"use client";

import { useState } from "react";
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
import { UzunMetinAlani } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import { basvuruyuOnayla, basvuruyuReddet } from "@/lib/dogrulama/islemler";
import { onaySemasi, retSemasi } from "@/lib/dogrulama/sema";

/** Yönetici kararı. Geri alınamadığı için iki karar da onay penceresinden geçer. */
export function KararDugmeleri({ basvuruId, firmaAdi }: { basvuruId: string; firmaAdi: string }) {
  const [acik, setAcik] = useState<"onay" | "ret" | null>(null);
  const kimlik = <input type="hidden" name="basvuru_id" value={basvuruId} />;

  return (
    <div className="flex flex-wrap gap-2">
      <AlertDialog open={acik === "onay"} onOpenChange={(ac) => setAcik(ac ? "onay" : null)}>
        <AlertDialogTrigger asChild>
          <Button variant="outline">Onayla</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Başvuru onaylansın mı?</AlertDialogTitle>
            <AlertDialogDescription>
              Vergi levhasındaki ad ve numaranın başvuruyla aynı olduğunu onaylıyorsunuz. {firmaAdi}{" "}
              herkese “Doğrulanmış” rozetiyle görünecek. Bu karar geri alınamaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <IslemFormu
            islem={basvuruyuOnayla}
            sema={onaySemasi}
            gonder="Evet, onayla"
            gonderiliyor="Onaylanıyor…"
          >
            {kimlik}
          </IslemFormu>
          <AlertDialogCancel>Vazgeç</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={acik === "ret"} onOpenChange={(ac) => setAcik(ac ? "ret" : null)}>
        <AlertDialogTrigger asChild>
          <Button variant="outline">Reddet</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Başvuru reddedilsin mi?</AlertDialogTitle>
            <AlertDialogDescription>
              {firmaAdi} gerekçeyi görür ve yeniden başvurabilir. Bu karar geri alınamaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <IslemFormu
            islem={basvuruyuReddet}
            sema={retSemasi}
            gonder="Başvuruyu reddet"
            gonderiliyor="Reddediliyor…"
            dugmeTuru="destructive"
          >
            {kimlik}
            <UzunMetinAlani
              ad="ret_gerekcesi"
              etiket="Ret gerekçesi"
              maxLength={1000}
              yardim="Başvuranın neyi düzeltmesi gerektiğini yazın."
            />
          </IslemFormu>
          <AlertDialogCancel>Vazgeç</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
