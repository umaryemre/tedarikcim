"use client";

import { useState } from "react";
import { TalepOnerisiKutusu } from "@/components/ai/talep-onerisi";
import { MetinAlani, SecenekGrubu, SecimAlani, UzunMetinAlani } from "@/components/ortak/alan";
import { Bolum } from "@/components/ortak/bolum";
import { IslemFormu } from "@/components/ortak/islem-formu";
import type { AiDurumu } from "@/lib/ai/kullanim";
import { AI_KAPALI } from "@/lib/ai/sema";
import { GONDERI_TURU_ETIKETI, GORUNURLUK_ETIKETI } from "@/lib/etiketler";
import { ilanAc, ilanDuzenle } from "@/lib/gonderi/islemler";
import type { GonderiTuru } from "@/lib/gonderi/kurallar";
import { COKLU_ALANLAR, gonderiDuzenlemeSemasi, yeniGonderiSemasi } from "@/lib/gonderi/sema";
import type { GonderiAyrintisi } from "@/lib/gonderi/sorgular";
import { ILLER } from "@/lib/profil/iller";
import { GorselAlani } from "./gorsel-alani";
import { ParcaListesi } from "./parca-listesi";

const TUR_ACIKLAMASI: Record<GonderiTuru, string> = {
  uretim_talebi: "Bir ürünü sizin için ürettirmek istiyorsunuz.",
  toptan_alim: "Hazır bir ürünü toptan satın almak istiyorsunuz.",
  stok_ilani: "Elinizdeki hazır stoku satışa sunuyorsunuz.",
};

const GORUNURLUK_SECENEKLERI = [
  { deger: "herkes", etiket: GORUNURLUK_ETIKETI.herkes, aciklama: "Üye olmayanlar da görür." },
  {
    deger: "dogrulanmis",
    etiket: GORUNURLUK_ETIKETI.dogrulanmis,
    aciklama: "Yalnızca vergi levhası onaylanmış üretici ve toptancılar görür.",
  },
];

type GonderiFormuProps = {
  kategoriler: readonly { id: string; ad: string }[];
  /** Tarih seçicinin en erken günü (YYYY-AA-GG), sunucudan gelir. */
  bugun: string;
} & (
  | { gonderi?: undefined; turler: readonly GonderiTuru[]; sehir?: string; ai?: AiDurumu; firmaId?: string }
  | { gonderi: GonderiAyrintisi }
);

/** İlan açma ve düzenleme. Tür, ilan açıldıktan sonra değiştirilemez. */
export function GonderiFormu(props: GonderiFormuProps) {
  const { kategoriler, bugun, gonderi } = props;
  const turler = props.gonderi ? [props.gonderi.tur] : props.turler;
  const [tur, setTur] = useState<string | undefined>(turler.length === 1 ? turler[0] : undefined);
  const [hazirlaniyor, setHazirlaniyor] = useState(false);
  const uretim = tur === "uretim_talebi";
  const ai = props.gonderi ? undefined : props.ai;
  const [kalan, setKalan] = useState(ai?.kalan ?? null);

  return (
    <IslemFormu
      islem={gonderi ? ilanDuzenle : ilanAc}
      sema={gonderi ? gonderiDuzenlemeSemasi : yeniGonderiSemasi}
      coklu={COKLU_ALANLAR}
      gonder={gonderi ? "Değişiklikleri kaydet" : "İlanı yayınla"}
      gonderiliyor={gonderi ? "Kaydediliyor…" : "Yayınlanıyor…"}
      hazirlaniyor={hazirlaniyor}
    >
      {gonderi ? (
        <input type="hidden" name="gonderi_id" value={gonderi.id} />
      ) : (
        <Bolum baslik="İlan türü">
          {props.firmaId && <input type="hidden" name="firma_id" value={props.firmaId} />}
          <SecenekGrubu
            ad="tur"
            etiket="Ne yapmak istiyorsunuz?"
            tekli
            secili={turler.length === 1 ? turler : []}
            degisti={setTur}
            secenekler={turler.map((deger) => ({
              deger,
              etiket: GONDERI_TURU_ETIKETI[deger],
              aciklama: TUR_ACIKLAMASI[deger],
            }))}
          />
        </Bolum>
      )}

      <Bolum baslik="İlan bilgileri">
        <MetinAlani
          ad="baslik"
          etiket="Başlık"
          maxLength={160}
          autoComplete="off"
          defaultValue={gonderi?.baslik}
          yardim="Ürünü kısaca yazın. Örnek: Logolu pamuklu iş tulumu"
        />
        <UzunMetinAlani
          ad="aciklama"
          etiket="Açıklama"
          rows={6}
          maxLength={5000}
          defaultValue={gonderi?.aciklama}
          yardim="Malzeme, ölçü, renk ve teslimat gibi teklif vermek için gereken bilgileri yazın."
        />
        {ai && (
          <div hidden={tur === "stok_ilani"}>
            {ai.acik ? (
              <TalepOnerisiKutusu kalan={kalan} kalanDegisti={setKalan} />
            ) : (
              <p className="rounded-md border bg-muted p-4 text-sm">{AI_KAPALI}</p>
            )}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <SecimAlani
            ad="kategori_id"
            etiket="Kategori"
            secenekler={kategoriler.map(({ id, ad }) => ({ deger: id, etiket: ad }))}
            defaultValue={gonderi?.kategori_id ?? ""}
          />
          <MetinAlani
            ad="adet"
            etiket="Adet"
            inputMode="numeric"
            maxLength={12}
            autoComplete="off"
            defaultValue={gonderi?.adet}
          />
          <SecimAlani
            ad="sehir"
            etiket="Şehir"
            secenekler={ILLER}
            defaultValue={gonderi?.sehir ?? (props.gonderi ? "" : (props.sehir ?? ""))}
          />
          <MetinAlani
            ad="son_tarih"
            etiket="Hedef teslim tarihi"
            istegeBagli
            type="date"
            min={gonderi?.son_tarih && gonderi.son_tarih < bugun ? gonderi.son_tarih : bugun}
            defaultValue={gonderi?.son_tarih ?? ""}
          />
        </div>
      </Bolum>

      {/* Tür değiştirilip geri dönülünce yazılan parçalar kaybolmasın diye
          bölüm kaldırılmaz, kapatılır; kapalı alanlar gönderilmez. */}
      <fieldset disabled={!uretim} hidden={!uretim} className="min-w-0">
        <legend className="sr-only">Parça listesi</legend>
        <Bolum baslik="Parça listesi (isteğe bağlı)">
          <ParcaListesi
            mevcut={gonderi?.parcalar}
            ai={ai?.acik ? { kalan, kalanDegisti: setKalan } : undefined}
          />
        </Bolum>
      </fieldset>

      <Bolum baslik="Görseller (isteğe bağlı)">
        <GorselAlani
          mevcut={gonderi?.gorseller}
          hazirlaniyor={hazirlaniyor}
          setHazirlaniyor={setHazirlaniyor}
        />
      </Bolum>

      <Bolum baslik="Görünürlük">
        <SecenekGrubu
          ad="gorunurluk"
          etiket="İlanı kimler görsün?"
          tekli
          secili={[gonderi?.gorunurluk ?? "herkes"]}
          secenekler={GORUNURLUK_SECENEKLERI}
        />
      </Bolum>
    </IslemFormu>
  );
}
