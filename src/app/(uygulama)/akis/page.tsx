import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { EtkinFiltreler } from "@/components/gonderi/etkin-filtreler";
import { FiltreCubugu } from "@/components/gonderi/filtre-cubugu";
import { GonderiListesi, GonderiListesiIskeleti } from "@/components/gonderi/gonderi-karti";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Sayfalar, Sekme } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Button } from "@/components/ui/button";
import { uygunTalepler } from "@/lib/ai/eslestirme";
import { ureticiBulAdresi } from "@/lib/ai/firma-arama";
import { sayiYaz } from "@/lib/bicim";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { BOS_FILTRE, filtreAdresi, filtreOku } from "@/lib/gonderi/filtre";
import { acilabilirTurler } from "@/lib/gonderi/kurallar";
import { akisOku, kategorileriOku } from "@/lib/gonderi/sorgular";
import { oturumOku, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = {
  title: "Akış",
  description: "Üretim talepleri, toptan alım talepleri ve toptan stok ilanları.",
};

const YOL = "/akis";
const BENIM = "benim";
const BENIM_YOLU = `${YOL}?liste=${BENIM}`;
const UYGUN = "uygun";

export default function AkisSayfasi({ searchParams }: PageProps<"/akis">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="Akış">
        Talepler ve stok ilanları, yeniden eskiye. Bazı ilanları yalnızca doğrulanmış firmalar
        görür.
      </SayfaBasligi>
      <Suspense fallback={<GonderiListesiIskeleti />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/akis">, "searchParams">) {
  const [oturum, parametreler] = await Promise.all([oturumOku(), searchParams]);
  const ilanAcabilir = oturum !== null && acilabilirTurler(oturum.roller).length > 0;
  const imlec = imlecOku(parametreler.imlec);
  const benim = ilanAcabilir && parametreler.liste === BENIM;
  const teklifVerir = oturum !== null && rolVarMi(oturum, "uretici", "toptanci");
  const uygun = teklifVerir && parametreler.liste === UYGUN;
  const ilanAc = (
    <Button asChild variant="outline">
      <Link href="/gonderi/yeni">İlan aç</Link>
    </Button>
  );

  return (
    <>
      {(ilanAcabilir || teklifVerir) && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Liste" className="flex flex-wrap gap-2">
            <Sekme ad="Tüm ilanlar" yol={YOL} etkin={!benim && !uygun} />
            {teklifVerir && <Sekme ad="Size uygun" yol={`${YOL}?liste=${UYGUN}`} etkin={uygun} />}
            {ilanAcabilir && <Sekme ad="İlanlarım" yol={BENIM_YOLU} etkin={benim} />}
          </nav>
          {ilanAcabilir && ilanAc}
        </div>
      )}
      {benim ? (
        <Ilanlarim imlec={imlec} sahipId={oturum.kullaniciId} />
      ) : uygun ? (
        <SizeUygun />
      ) : (
        <TumIlanlar imlec={imlec} parametreler={parametreler} />
      )}
    </>
  );
}

type ImlecliListe = { imlec: ReturnType<typeof imlecOku> };

const LISTE_SONU = (
  <BosDurum
    baslik="Daha eski ilan yok"
    aciklama="Listenin sonuna geldiniz. En yeni ilanlar listenin başındadır."
  />
);

async function Ilanlarim({ imlec, sahipId }: ImlecliListe & { sahipId: string }) {
  const { gonderiler, sonraki } = await akisOku({ imlec, sahipId });
  return (
    <>
      {gonderiler.length > 0 ? (
        <GonderiListesi gonderiler={gonderiler} />
      ) : imlec ? (
        LISTE_SONU
      ) : (
        <BosDurum
          baslik="Henüz ilan açmadınız"
          aciklama="Açtığınız ilanlar, kapattıklarınızla birlikte burada durur."
        />
      )}
      <Sayfalar
        ad="ilanlar"
        basYolu={imlec && BENIM_YOLU}
        sonrakiYol={sonraki && `${BENIM_YOLU}&${new URLSearchParams({ imlec: sonraki })}`}
      />
    </>
  );
}

/** Üreticinin ve toptancının tanıtımına, yeteneklerine ve ürünlerine uyan açık talepler. */
async function SizeUygun() {
  const oneriler = await uygunTalepler();
  if (oneriler.length === 0) {
    return (
      <BosDurum
        baslik="Size uygun açık talep bulunamadı"
        aciklama="Öneriler firma tanıtımınıza ve kataloğunuza göre seçilir. Tanıtımınıza ne ürettiğinizi açıkça yazdığınızdan emin olun."
        eylem={
          <Button asChild variant="outline">
            <Link href="/profil">Tanıtımı düzenle</Link>
          </Button>
        }
      />
    );
  }
  return (
    <>
      <p className="text-muted-foreground">
        Tanıtımınıza, yeteneklerinize ve kataloğunuza uyan talepler, en uygunu önce. Teklif
        verdikleriniz burada görünmez.
      </p>
      <GonderiListesi
        gonderiler={oneriler.map(({ gonderi }) => gonderi)}
        nedenler={new Map(oneriler.map(({ gonderi, neden }) => [gonderi.id, neden]))}
      />
    </>
  );
}

async function TumIlanlar({
  imlec,
  parametreler,
}: ImlecliListe & { parametreler: Record<string, unknown> }) {
  const kategoriler = await kategorileriOku();
  const okunan = filtreOku(parametreler);
  const kategori = kategoriler.find(({ slug }) => slug === okunan.kategori);
  const filtre = { ...okunan, kategori: kategori?.slug ?? "" };
  const filtreli = filtreAdresi(filtre) !== YOL;
  const { gonderiler, sonraki, toplam } = await akisOku({
    imlec,
    ara: filtre.ara,
    tur: filtre.tur || undefined,
    kategoriId: kategori?.id,
    dogrulanmis: filtre.dogrulanmis,
    say: filtreli && !imlec,
  });

  return (
    <>
      <FiltreCubugu
        filtre={filtre}
        kategoriler={kategoriler.map(({ slug, ad }) => ({ slug, ad }))}
      />
      <EtkinFiltreler filtre={filtre} kategoriAdi={kategori?.ad} />
      {/* Bölge hep durur; sonuç değişince ekran okuyucu yeni sayıyı okur. */}
      <p role="status" className="text-sm text-muted-foreground empty:sr-only">
        {toplam === null ? null : `${sayiYaz(toplam)} ilan bulundu.`}
      </p>
      {gonderiler.length > 0 ? (
        <GonderiListesi gonderiler={gonderiler} />
      ) : imlec ? (
        LISTE_SONU
      ) : filtreli ? (
        <BosDurum
          simge={SearchX}
          baslik="Aramanıza uyan ilan yok"
          aciklama="Daha kısa ya da başka bir sözcük deneyin, filtrelerden birini kaldırın."
          eylem={
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button asChild variant="outline">
                <Link href={filtreAdresi(BOS_FILTRE)}>Bütün ilanları göster</Link>
              </Button>
              {filtre.ara.length >= 3 && (
                <Button asChild variant="outline">
                  <Link href={ureticiBulAdresi(filtre.ara)}>Bunu üreten firmaları ara</Link>
                </Button>
              )}
            </div>
          }
        />
      ) : (
        <BosDurum
          baslik="Henüz ilan yok"
          aciklama="Yeni talepler ve stok ilanları yayınlandığında burada görünür."
        />
      )}
      <Sayfalar
        ad="ilanlar"
        basYolu={imlec && filtreAdresi(filtre)}
        sonrakiYol={sonraki && filtreAdresi(filtre, sonraki)}
      />
    </>
  );
}
