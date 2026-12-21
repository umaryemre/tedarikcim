"use client";

import { useState } from "react";
import { GorselAlani } from "@/components/gonderi/gorsel-alani";
import { MetinAlani, SecimAlani, UzunMetinAlani } from "@/components/ortak/alan";
import { Bolum } from "@/components/ortak/bolum";
import { IslemFormu } from "@/components/ortak/islem-formu";
import { urunDuzenle, urunEkle } from "@/lib/stok/islemler";
import { BIRIMLER } from "@/lib/stok/kurallar";
import { COKLU_ALANLAR, urunDuzenlemeSemasi, yeniUrunSemasi } from "@/lib/stok/sema";
import type { UrunAyrintisi } from "@/lib/stok/sorgular";
import { KademeListesi } from "./kademe-listesi";

/** Kataloğa ürün ekleme ve düzenleme. */
export function UrunFormu({
  kategoriler,
  urun,
}: {
  kategoriler: readonly { id: string; ad: string }[];
  urun?: UrunAyrintisi;
}) {
  const [hazirlaniyor, setHazirlaniyor] = useState(false);
  return (
    <IslemFormu
      islem={urun ? urunDuzenle : urunEkle}
      sema={urun ? urunDuzenlemeSemasi : yeniUrunSemasi}
      coklu={COKLU_ALANLAR}
      gonder={urun ? "Değişiklikleri kaydet" : "Ürünü ekle"}
      gonderiliyor={urun ? "Kaydediliyor…" : "Ekleniyor…"}
      hazirlaniyor={hazirlaniyor}
    >
      {urun && <input type="hidden" name="urun_id" value={urun.id} />}

      <Bolum baslik="Ürün bilgileri">
        <MetinAlani
          ad="ad"
          etiket="Ürün adı"
          maxLength={160}
          autoComplete="off"
          defaultValue={urun?.ad}
          yardim="Ölçü ya da ambalajı da yazın. Örnek: Ayçiçek yağı 5 L"
        />
        <UzunMetinAlani
          ad="aciklama"
          etiket="Açıklama"
          istegeBagli
          rows={5}
          maxLength={3000}
          defaultValue={urun?.aciklama}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SecimAlani
            ad="kategori_id"
            etiket="Kategori"
            secenekler={kategoriler.map(({ id, ad }) => ({ deger: id, etiket: ad }))}
            defaultValue={urun?.kategori_id ?? ""}
          />
          <SecimAlani
            ad="birim"
            etiket="Birim"
            secenekler={BIRIMLER}
            defaultValue={urun?.birim ?? "adet"}
          />
          <MetinAlani
            ad="stok_adedi"
            etiket="Stok adedi"
            inputMode="numeric"
            maxLength={12}
            autoComplete="off"
            defaultValue={urun?.stok_adedi}
            yardim="Seçtiğiniz birim cinsinden. Tükendiyse 0 yazın."
          />
        </div>
      </Bolum>

      <Bolum baslik="Fiyat">
        <p className="text-muted-foreground">
          Çok alana daha düşük fiyat vermek için kademe ekleyin. Her kademe, bir sonraki kademenin
          adedine kadar geçerlidir.
        </p>
        <KademeListesi mevcut={urun?.kademeler} />
      </Bolum>

      <Bolum baslik="Görsel (isteğe bağlı)">
        <GorselAlani
          enCok={1}
          gorunenYer="katalogda"
          mevcut={urun?.gorsel ? [{ id: urun.id, adres: urun.gorsel }] : []}
          hazirlaniyor={hazirlaniyor}
          setHazirlaniyor={setHazirlaniyor}
        />
      </Bolum>
    </IslemFormu>
  );
}
