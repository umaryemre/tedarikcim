"use client";

import { UzunMetinAlani } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import { EN_COK_ACIKLAMA } from "@/lib/anlasma/kurallar";
import { urunKaldir } from "@/lib/yonetim/islemler";
import { urunKaldirmaSemasi } from "@/lib/yonetim/sema";

/** Yöneticinin tek bir ürünü gerekçeyle katalogdan kaldırması. */
export function UrunKaldirmaFormu({ urunId }: { urunId: string }) {
  return (
    <IslemFormu
      islem={urunKaldir}
      sema={urunKaldirmaSemasi}
      gonder="Ürünü kaldır"
      gonderiliyor="Kaydediliyor…"
      dugmeTuru="destructive"
      onay={() => ({
        soru: "Ürün katalogdan kaldırılsın mı?",
        sonuc:
          "Bu karar geri alınamaz. Toptancı gerekçenizi görür, ürünü düzenleyemez ve kataloğa geri koyamaz.",
        onayla: "Evet, kaldır",
      })}
    >
      <input type="hidden" name="urun_id" value={urunId} />
      <UzunMetinAlani
        ad="gerekce"
        etiket="Gerekçe"
        rows={3}
        maxLength={EN_COK_ACIKLAMA}
        yardim="Toptancı bu metni görür. Ürünün hangi kurala uymadığını açıkça yazın."
      />
    </IslemFormu>
  );
}
