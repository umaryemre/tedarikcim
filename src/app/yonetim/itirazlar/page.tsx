import type { Metadata } from "next";
import { Suspense } from "react";
import { ItirazDurumuRozeti } from "@/components/itiraz/rozetler";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Sekme } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { YalnizcaYonetici } from "@/components/ortak/yalnizca-yonetici";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { ListeGezinme, SatirBaglantisi, YonetimTablosu } from "@/components/yonetim/yonetim-tablosu";
import { zamanYaz } from "@/lib/bicim";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { ITIRAZ_NEDENI_ETIKETI, ITIRAZ_SONUCU_ETIKETI } from "@/lib/etiketler";
import { itirazlariListele } from "@/lib/itiraz/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "İtirazlar" };

const YOL = "/yonetim/itirazlar";

export default function ItirazlarSayfasi({ searchParams }: PageProps<"/yonetim/itirazlar">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="İtirazlar">
        İtiraz açılan sipariş, karar verilene kadar durur. En uzun bekleyen önde gelir.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} etiket="İtirazlar yükleniyor…" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/yonetim/itirazlar">, "searchParams">) {
  const [oturum, { liste, imlec: ham }] = await Promise.all([oturumIste(YOL), searchParams]);
  if (!rolVarMi(oturum, "yonetici")) return <YalnizcaYonetici />;

  const kararli = liste === "kararli";
  const imlec = imlecOku(ham);
  const { itirazlar, sonraki } = await itirazlariListele({
    bolum: kararli ? "kararli" : "bekleyen",
    imlec,
  });
  return (
    <>
      <nav aria-label="İtiraz listeleri" className="flex flex-wrap gap-2">
        <Sekme ad="Karar bekleyenler" yol={YOL} etkin={!kararli} />
        <Sekme ad="Karara bağlananlar" yol={`${YOL}?liste=kararli`} etkin={kararli} />
      </nav>
      {itirazlar.length === 0 ? (
        <BosDurum
          baslik={
            imlec
              ? "Başka itiraz yok"
              : kararli
                ? "Henüz karara bağlanan itiraz yok"
                : "Karar bekleyen itiraz yok"
          }
          aciklama={
            imlec
              ? "Listenin sonuna geldiniz."
              : kararli
                ? "Verdiğiniz kararlar burada, yeniden eskiye sıralanır."
                : "Bir taraf siparişe itiraz açtığında burada görünür."
          }
        />
      ) : (
        <YonetimTablosu
          aciklama="İtirazlar"
          satirlar={itirazlar}
          sutunlar={[
            {
              ad: "Sipariş",
              icerik: ({ id, anlasma }) => (
                <SatirBaglantisi yol={`${YOL}/${id}`}>{anlasma.baslik}</SatirBaglantisi>
              ),
            },
            { ad: "Neden", icerik: ({ neden }) => ITIRAZ_NEDENI_ETIKETI[neden] },
            {
              ad: "Açan",
              icerik: ({ acan_id, anlasma }) =>
                acan_id === anlasma.alici_id
                  ? `${anlasma.alici_ad} (alıcı)`
                  : `${anlasma.saglayici_ad} (firma)`,
            },
            kararli
              ? {
                  ad: "Karar",
                  icerik: ({ sonuc, karar_zamani }) =>
                    sonuc && karar_zamani
                      ? `${ITIRAZ_SONUCU_ETIKETI[sonuc]}, ${zamanYaz(karar_zamani)}`
                      : "Yok",
                }
              : { ad: "Açılma zamanı", icerik: ({ olusturulma }) => zamanYaz(olusturulma) },
            { ad: "Durum", icerik: (itiraz) => <ItirazDurumuRozeti durum={itiraz.durum} /> },
          ]}
        />
      )}
      <ListeGezinme
        ad="itirazlar"
        basYolu={imlec && (kararli ? `${YOL}?liste=kararli` : YOL)}
        sonrakiYol={
          sonraki &&
          `${YOL}?${new URLSearchParams({ ...(kararli && { liste: "kararli" }), imlec: sonraki })}`
        }
      />
    </>
  );
}
