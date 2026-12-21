"use client";

import { IslemFormu } from "@/components/ortak/islem-formu";
import { urunDurumuDegistir } from "@/lib/stok/islemler";
import { urunDurumuSemasi } from "@/lib/stok/sema";

/** Ürünü katalogdan kaldırma ve geri koyma. */
export function UrunDurumuDugmesi({ urunId, aktif }: { urunId: string; aktif: boolean }) {
  return (
    <IslemFormu
      islem={urunDurumuDegistir}
      sema={urunDurumuSemasi}
      gonder={aktif ? "Katalogdan kaldır" : "Kataloğa geri koy"}
      gonderiliyor="Kaydediliyor…"
      dugmeTuru="outline"
    >
      <input type="hidden" name="urun_id" value={urunId} />
      <input type="hidden" name="aktif" value={aktif ? "hayir" : "evet"} />
    </IslemFormu>
  );
}
