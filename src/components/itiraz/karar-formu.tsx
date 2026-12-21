"use client";

import { SecenekGrubu, UzunMetinAlani } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import { EN_COK_ACIKLAMA } from "@/lib/anlasma/kurallar";
import { itirazKararVer } from "@/lib/itiraz/islemler";
import type { ItirazSonucu } from "@/lib/itiraz/kurallar";
import { kararSemasi } from "@/lib/itiraz/sema";

/** Yöneticinin gerekçeli kararı. Geri alınamadığı için sonucu onay penceresinde yazar. */
export function KararFormu({
  itirazId,
  oncekiAdim,
  yanitVar,
}: {
  itirazId: string;
  /** Siparişin döneceği adımın adı: "Üretimde". */
  oncekiAdim: string;
  yanitVar: boolean;
}) {
  const secenekler: Record<ItirazSonucu, { etiket: string; aciklama: string }> = {
    surdur: {
      etiket: "Siparişi sürdür",
      aciklama: `Sipariş itirazdan önceki adımdan (${oncekiAdim}) devam eder.`,
    },
    iptal: {
      etiket: "Siparişi iptal et",
      aciklama: "Anlaşma biter; alıcı aynı ilan için yeniden teklif alabilir.",
    },
    tamamlandi: {
      etiket: "Tamamlandı say",
      aciklama: "Sipariş tamamlanır; taraflar birbirine puan verebilir.",
    },
  };
  return (
    <IslemFormu
      islem={itirazKararVer}
      sema={kararSemasi}
      gonder="Kararı ver"
      gonderiliyor="Kaydediliyor…"
      onay={(veri) => {
        const secim = secenekler[veri.get("sonuc") as ItirazSonucu];
        return {
          soru: `${secim.etiket}: karar verilsin mi?`,
          sonuc: `${secim.aciklama} Karar ve gerekçesi iki tarafa bildirilir, geri alınamaz.${
            yanitVar ? "" : " Karşı taraf itiraza henüz yanıt vermedi."
          }`,
          onayla: "Evet, kararı ver",
        };
      }}
    >
      <input type="hidden" name="itiraz_id" value={itirazId} />
      <SecenekGrubu
        ad="sonuc"
        etiket="Karar"
        tekli
        secili={[]}
        secenekler={Object.entries(secenekler).map(([deger, metin]) => ({ deger, ...metin }))}
      />
      <UzunMetinAlani
        ad="gerekce"
        etiket="Kararın gerekçesi"
        rows={5}
        maxLength={EN_COK_ACIKLAMA}
        yardim="İki taraf da görür. Hangi kayda dayandığınızı yazın."
      />
    </IslemFormu>
  );
}
