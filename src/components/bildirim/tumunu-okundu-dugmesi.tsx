"use client";

import { IslemFormu } from "@/components/ortak/islem-formu";
import { tumunuOkunduYap } from "@/lib/bildirim/islemler";
import { bosSema } from "@/lib/bildirim/sema";

export function TumunuOkunduDugmesi() {
  return (
    <IslemFormu
      islem={tumunuOkunduYap}
      sema={bosSema}
      gonder="Tümünü okundu yap"
      gonderiliyor="İşaretleniyor…"
      dugmeTuru="outline"
      basariylaKapan
    >
      {null}
    </IslemFormu>
  );
}
