"use client";

import { SecenekGrubu, UzunMetinAlani } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import { SIKAYET_NEDENI_ETIKETI } from "@/lib/etiketler";
import { ilanSikayetEt } from "@/lib/sikayet/islemler";
import { EN_COK_SIKAYET_ACIKLAMASI, SIKAYET_NEDENLERI, sikayetSemasi } from "@/lib/sikayet/sema";

export function SikayetFormu({ gonderiId }: { gonderiId: string }) {
  return (
    <IslemFormu
      islem={ilanSikayetEt}
      sema={sikayetSemasi}
      gonder="Şikâyeti gönder"
      gonderiliyor="Gönderiliyor…"
      dugmeTuru="outline"
      basariylaKapan
    >
      <input type="hidden" name="gonderi_id" value={gonderiId} />
      <SecenekGrubu
        ad="neden"
        etiket="Şikâyetin nedeni"
        tekli
        secili={[]}
        secenekler={SIKAYET_NEDENLERI.map((deger) => ({ deger, etiket: SIKAYET_NEDENI_ETIKETI[deger] }))}
      />
      <UzunMetinAlani
        ad="aciklama"
        etiket="Açıklama"
        istegeBagli
        maxLength={EN_COK_SIKAYET_ACIKLAMASI}
        yardim="“Diğer” seçerseniz sorunu yazmanız gerekir. Adınızı ilan sahibi görmez."
      />
    </IslemFormu>
  );
}
