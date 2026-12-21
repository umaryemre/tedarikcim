"use client";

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
import { teklifGeriCek } from "@/lib/teklif/islemler";
import { teklifSemasi } from "@/lib/teklif/sema";

/** Geri çekilen teklif yeniden açılamadığı için onay istenir. */
export function GeriCekDugmesi({ teklifId, ilan }: { teklifId: string; ilan: string }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost">
          Geri çek<span className="sr-only">: {ilan}</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Teklif geri çekilsin mi?</AlertDialogTitle>
          <AlertDialogDescription>
            Alıcı bu teklifi artık göremez ve kabul edemez. Geri çekilen teklif yeniden açılamaz;
            ilan açıksa yeni teklif verebilirsiniz.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <IslemFormu
          islem={teklifGeriCek}
          sema={teklifSemasi}
          gonder="Evet, geri çek"
          gonderiliyor="Geri çekiliyor…"
          dugmeTuru="destructive"
        >
          <input type="hidden" name="teklif_id" value={teklifId} />
        </IslemFormu>
        <AlertDialogCancel>Vazgeç</AlertDialogCancel>
      </AlertDialogContent>
    </AlertDialog>
  );
}
