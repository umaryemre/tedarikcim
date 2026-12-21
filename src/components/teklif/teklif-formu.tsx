"use client";

import { useState, type ChangeEvent } from "react";
import { MetinAlani, SecenekGrubu, UzunMetinAlani } from "@/components/ortak/alan";
import { Bolum } from "@/components/ortak/bolum";
import { IslemFormu } from "@/components/ortak/islem-formu";
import { paraYaz, sayiYaz, tutarYaz } from "@/lib/bicim";
import { adetAlani } from "@/lib/gonderi/sema";
import { teklifDuzenle, teklifVer } from "@/lib/teklif/islemler";
import {
  EN_COK_NOT,
  EN_UZUN_GECERLILIK,
  gunEkle,
  toplamMaliyet,
  VARSAYILAN_GECERLILIK,
  type Kapsam,
} from "@/lib/teklif/kurallar";
import {
  maliyetAlanlari,
  TAMAMI_DEGERI,
  teklifDuzenlemeSemasi,
  yeniTeklifSemasi,
} from "@/lib/teklif/sema";
import type { DuzenlenecekTeklif } from "@/lib/teklif/sorgular";

const enAzSemasi = adetAlani("");
const tutar = (kurus: number | null | undefined) => (kurus == null ? "" : tutarYaz(kurus));
const degeri = ({ parcaId }: Kapsam) => parcaId ?? TAMAMI_DEGERI;

/** Teklif verme ve düzenleme. Kapsam yalnızca yeni teklifte seçilir. */
export function TeklifFormu({
  gonderiId,
  kapsamlar,
  bugun,
  teklif,
}: {
  gonderiId: string;
  /** Teklif verilebilecek kapsamlar; düzenlemede yalnızca teklifin kendi kapsamı. */
  kapsamlar: readonly Kapsam[];
  bugun: string;
  teklif?: DuzenlenecekTeklif;
}) {
  const [secili, setSecili] = useState(degeri(kapsamlar[0]));
  const [numune, setNumune] = useState(teklif?.numune ?? false);
  const [yazilan, setYazilan] = useState({
    birim_fiyat: tutar(teklif?.birim_fiyat_kurus),
    kalip_maliyeti: tutar(teklif?.kalip_maliyeti_kurus),
    numune_ucreti: tutar(teklif?.numune_ucreti_kurus),
    en_az_adet: String(teklif?.en_az_adet ?? ""),
  });
  const izle = (ad: keyof typeof yazilan) => ({
    defaultValue: yazilan[ad],
    onChange: (olay: ChangeEvent<HTMLInputElement>) => {
      const { value } = olay.target;
      setYazilan((onceki) => ({ ...onceki, [ad]: value }));
    },
  });
  const { adet } = kapsamlar.find((kapsam) => degeri(kapsam) === secili) ?? kapsamlar[0];

  return (
    <IslemFormu
      islem={teklif ? teklifDuzenle : teklifVer}
      sema={teklif ? teklifDuzenlemeSemasi : yeniTeklifSemasi}
      gonder={teklif ? "Değişiklikleri kaydet" : "Teklifi gönder"}
      gonderiliyor={teklif ? "Kaydediliyor…" : "Gönderiliyor…"}
    >
      {teklif ? (
        <input type="hidden" name="teklif_id" value={teklif.id} />
      ) : (
        <>
          <input type="hidden" name="gonderi_id" value={gonderiId} />
          {kapsamlar.length > 1 ? (
            <Bolum baslik="Kapsam">
              <SecenekGrubu
                ad="kapsam"
                etiket="Neye teklif veriyorsunuz?"
                tekli
                secenekler={kapsamlar.map((kapsam) => ({
                  deger: degeri(kapsam),
                  etiket: kapsam.ad,
                  aciklama: `${sayiYaz(kapsam.adet)} adet`,
                }))}
                secili={[degeri(kapsamlar[0])]}
                degisti={setSecili}
                yardim="Birden fazla parça için ayrı ayrı teklif verebilirsiniz."
              />
            </Bolum>
          ) : (
            <input type="hidden" name="kapsam" value={degeri(kapsamlar[0])} />
          )}
        </>
      )}

      <Bolum baslik="Fiyat ve adet">
        <div className="grid gap-4 sm:grid-cols-2">
          <MetinAlani
            ad="birim_fiyat"
            etiket="Birim fiyat (₺)"
            inputMode="decimal"
            maxLength={16}
            autoComplete="off"
            placeholder="42,50"
            {...izle("birim_fiyat")}
          />
          <MetinAlani
            ad="en_az_adet"
            etiket="En az adet"
            inputMode="numeric"
            maxLength={12}
            autoComplete="off"
            yardim="Bu fiyatı verebildiğiniz en düşük sipariş adedi."
            {...izle("en_az_adet")}
          />
          <MetinAlani
            ad="kalip_maliyeti"
            etiket="Kalıp maliyeti (₺)"
            istegeBagli
            inputMode="decimal"
            maxLength={16}
            autoComplete="off"
            yardim="Bir kez alınır. Yoksa 0 yazın; boş bırakırsanız alıcı “Belirtilmedi” görür."
            {...izle("kalip_maliyeti")}
          />
        </div>
      </Bolum>

      <Bolum baslik="Numune">
        <SecenekGrubu
          ad="numune"
          etiket="Üretimden önce numune gönderir misiniz?"
          tekli
          className="sm:grid-cols-2"
          secenekler={[
            { deger: "var", etiket: "Evet, gönderirim" },
            { deger: "yok", etiket: "Hayır" },
          ]}
          secili={teklif ? [teklif.numune ? "var" : "yok"] : []}
          degisti={(deger) => setNumune(deger === "var")}
        />
        {numune && (
          <div className="grid gap-4 sm:grid-cols-2">
            <MetinAlani
              ad="numune_ucreti"
              etiket="Numune ücreti (₺)"
              istegeBagli
              inputMode="decimal"
              maxLength={16}
              autoComplete="off"
              yardim="Ücretsizse 0 yazın."
              {...izle("numune_ucreti")}
            />
          </div>
        )}
      </Bolum>

      <Bolum baslik="Süre ve not">
        <div className="grid gap-4 sm:grid-cols-2">
          <MetinAlani
            ad="sure_gun"
            etiket="Teslim süresi (gün)"
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            defaultValue={teklif?.sure_gun}
          />
          <MetinAlani
            ad="gecerlilik_tarihi"
            etiket="Teklifin son geçerlilik günü"
            type="date"
            min={bugun}
            max={gunEkle(bugun, EN_UZUN_GECERLILIK)}
            defaultValue={teklif?.gecerlilik_tarihi ?? gunEkle(bugun, VARSAYILAN_GECERLILIK)}
            yardim="Bu günden sonra teklif kabul edilemez."
          />
        </div>
        <UzunMetinAlani
          ad="not_metni"
          etiket="Not"
          istegeBagli
          rows={4}
          maxLength={EN_COK_NOT}
          defaultValue={teklif?.not_metni ?? ""}
          yardim="Malzeme, ödeme ve teslimat koşulları gibi bilgiler."
        />
      </Bolum>

      <ToplamOzeti yazilan={yazilan} numune={numune} adet={adet} />
    </IslemFormu>
  );
}

/** Yazılanlara göre alıcının göreceği toplam; yazarken yenilenir. */
function ToplamOzeti({
  yazilan,
  numune,
  adet,
}: {
  yazilan: Record<keyof typeof maliyetAlanlari | "en_az_adet", string>;
  numune: boolean;
  adet: number;
}) {
  const birim = maliyetAlanlari.birim_fiyat.safeParse(yazilan.birim_fiyat);
  const kalip = maliyetAlanlari.kalip_maliyeti.safeParse(yazilan.kalip_maliyeti);
  const ucret = maliyetAlanlari.numune_ucreti.safeParse(numune ? yazilan.numune_ucreti : "");
  const enAz = enAzSemasi.safeParse(yazilan.en_az_adet);
  const satirlar: [string, string][] =
    birim.success && kalip.success && ucret.success
      ? [
          [`${paraYaz(birim.data)} × ${sayiYaz(adet)} adet`, paraYaz(birim.data * adet)],
          ...(kalip.data ? [["Kalıp maliyeti", paraYaz(kalip.data)] as [string, string]] : []),
          ...(ucret.data ? [["Numune ücreti", paraYaz(ucret.data)] as [string, string]] : []),
        ]
      : [];

  return (
    <section aria-label="Toplam maliyet" className="flex flex-col gap-2 rounded-lg border bg-muted p-4">
      <div role="status" className="flex flex-col gap-2">
        {satirlar.map(([ad, deger]) => (
          <p key={ad} className="flex flex-wrap justify-between gap-x-4">
            <span className="text-muted-foreground">{ad}</span>
            <span className="ml-auto tabular-nums">{deger}</span>
          </p>
        ))}
        {birim.success && kalip.success && ucret.success ? (
          <p className="flex flex-wrap justify-between gap-x-4 font-semibold">
            <span>Alıcının göreceği toplam</span>
            <span className="ml-auto tabular-nums">
              {paraYaz(
                toplamMaliyet(
                  {
                    birim_fiyat_kurus: birim.data,
                    kalip_maliyeti_kurus: kalip.data,
                    numune_ucreti_kurus: ucret.data,
                  },
                  adet,
                ),
              )}
            </span>
          </p>
        ) : (
          <p className="text-muted-foreground">
            {birim.success
              ? "Kalıp ya da numune tutarını düzeltince toplam burada görünür."
              : `Birim fiyatı yazınca ${sayiYaz(adet)} adet için toplam burada görünür.`}
          </p>
        )}
        {enAz.success && enAz.data > adet && (
          <p className="text-sm text-warning">
            En az adediniz talepten yüksek; alıcıya uyarı gösterilir. Teklif kabul edilirse anlaşma{" "}
            {sayiYaz(adet)} adet üzerinden yapılır.
          </p>
        )}
      </div>
    </section>
  );
}
