import type { Metadata } from "next";
import { Suspense } from "react";
import { z } from "zod";
import { BasvuruDurumuRozeti } from "@/components/ortak/basvuru-durumu-rozeti";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Sekme } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { YalnizcaYonetici } from "@/components/ortak/yalnizca-yonetici";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { ListeGezinme, SatirBaglantisi, YonetimTablosu } from "@/components/yonetim/yonetim-tablosu";
import { tarihYaz } from "@/lib/bicim";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { basvurulariListele } from "@/lib/dogrulama/sorgular";
import { BASVURU_DURUMU_ETIKETI } from "@/lib/etiketler";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Doğrulama başvuruları" };

const YOL = "/yonetim/dogrulamalar";
const DURUMLAR = ["beklemede", "onaylandi", "reddedildi"] as const;
const durumSemasi = z.enum(DURUMLAR).catch("beklemede");

export default function DogrulamalarSayfasi({ searchParams }: PageProps<"/yonetim/dogrulamalar">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="Doğrulama başvuruları">
        En uzun bekleyen başvuru önde gelir. Vergi levhasını görmek için başvuruyu açın.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} etiket="Başvurular yükleniyor…" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/yonetim/dogrulamalar">, "searchParams">) {
  const oturum = await oturumIste(YOL);
  if (!rolVarMi(oturum, "yonetici")) return <YalnizcaYonetici />;

  const { durum: hamDurum, imlec: hamImlec } = await searchParams;
  const durum = durumSemasi.parse(hamDurum);
  const imlec = imlecOku(hamImlec);
  const { basvurular, sonraki } = await basvurulariListele(durum, imlec);
  const listeYolu = `${YOL}?durum=${durum}`;

  return (
    <>
      <nav aria-label="Başvuru durumu" className="flex flex-wrap gap-2">
        {DURUMLAR.map((secenek) => (
          <Sekme
            key={secenek}
            ad={BASVURU_DURUMU_ETIKETI[secenek]}
            yol={`${YOL}?durum=${secenek}`}
            etkin={secenek === durum}
          />
        ))}
      </nav>
      {basvurular.length === 0 ? (
        <BosDurum
          baslik={imlec ? "Başka başvuru yok" : "Bu durumda başvuru yok"}
          aciklama={
            imlec
              ? "Listenin sonuna geldiniz."
              : "Yeni başvurular geldiğinde burada, eskiden yeniye sıralanır."
          }
        />
      ) : (
        <YonetimTablosu
          aciklama="Doğrulama başvuruları"
          satirlar={basvurular}
          sutunlar={[
            {
              ad: "Firma",
              icerik: ({ id, firma }) => <SatirBaglantisi yol={`${YOL}/${id}`}>{firma.ad}</SatirBaglantisi>,
            },
            { ad: "Başvuran", icerik: ({ basvuran }) => basvuran.ad_soyad || "Ad yazılmamış" },
            { ad: "Şehir", icerik: ({ firma }) => firma.sehir },
            { ad: "Başvuru tarihi", icerik: ({ olusturulma }) => tarihYaz(olusturulma) },
            { ad: "Durum", icerik: (basvuru) => <BasvuruDurumuRozeti durum={basvuru.durum} /> },
          ]}
        />
      )}
      <ListeGezinme
        ad="başvurular"
        basYolu={imlec && listeYolu}
        sonrakiYol={sonraki && `${listeYolu}&imlec=${encodeURIComponent(sonraki)}`}
      />
    </>
  );
}
