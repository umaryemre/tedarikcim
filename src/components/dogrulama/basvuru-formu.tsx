"use client";

import { MetinAlani } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import { basvuruYap } from "@/lib/dogrulama/islemler";
import { basvuruSemasi, IZINLI_TURLER } from "@/lib/dogrulama/sema";

export function BasvuruFormu() {
  return (
    <IslemFormu
      islem={basvuruYap}
      sema={basvuruSemasi}
      gonder="Başvuruyu gönder"
      gonderiliyor="Gönderiliyor…"
    >
      <MetinAlani
        ad="vergi_no"
        etiket="Vergi numarası"
        inputMode="numeric"
        autoComplete="off"
        maxLength={16}
        yardim="Şirketler için 10 haneli vergi, şahıs işletmeleri için 11 haneli T.C. kimlik numarası."
      />
      <MetinAlani ad="vergi_dairesi" etiket="Vergi dairesi" autoComplete="off" maxLength={80} />
      <MetinAlani
        ad="levha"
        etiket="Vergi levhası"
        type="file"
        accept={IZINLI_TURLER.join(",")}
        yardim="PDF, JPG ya da PNG; en fazla 5 MB. Dosyayı yalnızca siz ve yönetici görebilir."
      />
    </IslemFormu>
  );
}
