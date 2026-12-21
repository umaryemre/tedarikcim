"use client";

import { UzunMetinAlani } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import { EN_COK_ACIKLAMA } from "@/lib/anlasma/kurallar";
import { hesapAskisiDegistir } from "@/lib/yonetim/islemler";
import { askiSemasi } from "@/lib/yonetim/sema";

/** Hesabı askıya alma ya da yeniden açma. İkisinde de gerekçe zorunludur. */
export function AskiFormu({
  kullaniciId,
  ad,
  askida,
}: {
  kullaniciId: string;
  ad: string;
  /** Hesabın şimdiki hali. */
  askida: boolean;
}) {
  return (
    <IslemFormu
      islem={hesapAskisiDegistir}
      sema={askiSemasi}
      gonder={askida ? "Hesabı yeniden aç" : "Hesabı askıya al"}
      gonderiliyor="Kaydediliyor…"
      dugmeTuru={askida ? "default" : "destructive"}
      onay={() =>
        askida
          ? {
              soru: "Hesap yeniden açılsın mı?",
              sonuc: `${ad} yeniden işlem yapabilir; ilanları ve ürünleri tekrar görünür.`,
              onayla: "Evet, hesabı aç",
            }
          : {
              soru: "Hesap askıya alınsın mı?",
              sonuc: `${ad} açık oturumunda bile hiçbir işlem yapamaz; ilanları ve ürünleri gizlenir. Gerekçenizi görür. Hesabı sonra yeniden açabilirsiniz.`,
              onayla: "Evet, askıya al",
            }
      }
    >
      <input type="hidden" name="kullanici_id" value={kullaniciId} />
      <input type="hidden" name="askida" value={askida ? "0" : "1"} />
      <UzunMetinAlani
        ad="gerekce"
        etiket="Gerekçe"
        rows={4}
        maxLength={EN_COK_ACIKLAMA}
        yardim="Kullanıcı bu metni görür."
      />
    </IslemFormu>
  );
}
