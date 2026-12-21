import type { Metadata } from "next";
import { Suspense } from "react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Sekme } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { YalnizcaYonetici } from "@/components/ortak/yalnizca-yonetici";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { SikayetDurumuRozeti } from "@/components/yonetim/sikayet-durumu-rozeti";
import { ListeGezinme, SatirBaglantisi, YonetimTablosu } from "@/components/yonetim/yonetim-tablosu";
import { zamanYaz } from "@/lib/bicim";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { SIKAYET_NEDENI_ETIKETI } from "@/lib/etiketler";
import { sikayetleriListele } from "@/lib/yonetim/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "İlan şikâyetleri" };

const YOL = "/yonetim/ilanlar";

export default function SikayetlerSayfasi({ searchParams }: PageProps<"/yonetim/ilanlar">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="İlan şikâyetleri">
        En uzun bekleyen şikâyet önde gelir. Şikâyet edilmemiş bir ilanı kaldırmak için ilanın
        sayfasındaki “İlanı denetle” bağlantısını kullanın.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} etiket="Şikâyetler yükleniyor…" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/yonetim/ilanlar">, "searchParams">) {
  const [oturum, { liste, imlec: ham }] = await Promise.all([oturumIste(YOL), searchParams]);
  if (!rolVarMi(oturum, "yonetici")) return <YalnizcaYonetici />;

  const incelenen = liste === "incelenen";
  const imlec = imlecOku(ham);
  const { sikayetler, sonraki } = await sikayetleriListele({
    bolum: incelenen ? "incelenen" : "yeni",
    imlec,
  });
  const listeYolu = incelenen ? `${YOL}?liste=incelenen` : YOL;
  return (
    <>
      <nav aria-label="Şikâyet listeleri" className="flex flex-wrap gap-2">
        <Sekme ad="Yeni" yol={YOL} etkin={!incelenen} />
        <Sekme ad="İncelenenler" yol={`${YOL}?liste=incelenen`} etkin={incelenen} />
      </nav>
      {sikayetler.length === 0 ? (
        <BosDurum
          baslik={imlec ? "Başka şikâyet yok" : incelenen ? "Henüz incelenen şikâyet yok" : "Yeni şikâyet yok"}
          aciklama={
            imlec
              ? "Listenin sonuna geldiniz."
              : incelenen
                ? "Karar verdiğiniz şikâyetler burada, yeniden eskiye sıralanır."
                : "Bir kullanıcı ilan şikâyet ettiğinde burada görünür."
          }
        />
      ) : (
        <YonetimTablosu
          aciklama="İlan şikâyetleri"
          satirlar={sikayetler}
          sutunlar={[
            {
              ad: "İlan",
              icerik: ({ gonderi }) => (
                <SatirBaglantisi yol={`${YOL}/${gonderi.id}`}>{gonderi.baslik}</SatirBaglantisi>
              ),
            },
            { ad: "Neden", icerik: ({ neden }) => SIKAYET_NEDENI_ETIKETI[neden] },
            incelenen
              ? { ad: "Karar zamanı", icerik: (s) => (s.karar_zamani ? zamanYaz(s.karar_zamani) : "Yok") }
              : { ad: "Şikâyet zamanı", icerik: ({ olusturulma }) => zamanYaz(olusturulma) },
            { ad: "Durum", icerik: (sikayet) => <SikayetDurumuRozeti durum={sikayet.durum} /> },
          ]}
        />
      )}
      <ListeGezinme
        ad="şikâyetler"
        basYolu={imlec && listeYolu}
        sonrakiYol={
          sonraki &&
          `${YOL}?${new URLSearchParams({ ...(incelenen && { liste: "incelenen" }), imlec: sonraki })}`
        }
      />
    </>
  );
}
