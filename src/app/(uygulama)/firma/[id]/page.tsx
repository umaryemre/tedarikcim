import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FirmaIletisim } from "@/components/firma/firma-iletisim";
import { FirmaUrunleri } from "@/components/firma/firma-urunleri";
import { Bilgi } from "@/components/ortak/bilgi";
import { Bolum } from "@/components/ortak/bolum";
import { BosDurum } from "@/components/ortak/bos-durum";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { Sayfalar } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { PuanDegeri, PuanOzeti } from "@/components/puan/puan-degeri";
import { PuanKaydi } from "@/components/puan/puan-kaydi";
import { sayiYaz, tarihYaz } from "@/lib/bicim";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { firmaProfiliOku, firmaPuanlariniOku, type FirmaProfili } from "@/lib/puan/sorgular";

export const metadata: Metadata = { title: "Firma" };

type Ozellikler = PageProps<"/firma/[id]">;

export default function FirmaSayfasi({ params, searchParams }: Ozellikler) {
  return (
    <Suspense fallback={<Yukleniyor satir={6} etiket="Firma yükleniyor…" />}>
      <Icerik params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Icerik({ params, searchParams }: Ozellikler) {
  const [{ id }, { imlec }] = await Promise.all([params, searchParams]);
  const firma = await firmaProfiliOku(id);
  if (!firma) notFound();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col items-start gap-3">
        <SayfaBasligi baslik={firma.ad}>
          {[firma.ilce, firma.sehir].filter(Boolean).join(", ")}
        </SayfaBasligi>
        {firma.dogrulandi && <DogrulanmisRozeti />}
      </div>
      <Suspense fallback={<Yukleniyor satir={1} etiket="İletişim seçenekleri yükleniyor…" />}>
        <FirmaIletisim firma={firma} />
      </Suspense>
      <Ozet firma={firma} />
      {(firma.aciklama || firma.yetenekler.length > 0) && (
        <Bolum baslik="Hakkında">
          {firma.aciklama && (
            <p className="whitespace-pre-line wrap-anywhere">{firma.aciklama}</p>
          )}
          {firma.yetenekler.length > 0 && (
            <ul aria-label="Yetenekler" className="flex flex-wrap gap-2">
              {firma.yetenekler.map((yetenek) => (
                <li key={yetenek} className="rounded-md border px-2 py-1 text-sm">
                  {yetenek}
                </li>
              ))}
            </ul>
          )}
        </Bolum>
      )}
      <Suspense fallback={<Yukleniyor satir={3} etiket="Ürünler yükleniyor…" />}>
        <FirmaUrunleri firmaId={firma.id} sahipId={firma.sahip_id} />
      </Suspense>
      <Suspense key={String(imlec)} fallback={<Yukleniyor satir={4} etiket="Puanlar yükleniyor…" />}>
        <Yorumlar firma={firma} imlec={imlec} />
      </Suspense>
    </div>
  );
}

function Ozet({ firma }: { firma: FirmaProfili }) {
  const olcutler = [
    ["Kalite", firma.kalite_ortalamasi],
    ["Zamanında teslim", firma.teslim_ortalamasi],
    ["Ödeme", firma.odeme_ortalamasi],
    ["İletişim", firma.iletisim_ortalamasi],
  ] as const;
  return (
    <Bolum baslik="Puanlar">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Bilgi ad="Genel puan">
          <PuanOzeti ortalama={firma.puan_ortalamasi} sayi={firma.puan_sayisi} />
        </Bilgi>
        <Bilgi ad="Tamamlanan iş">{sayiYaz(firma.tamamlanan_is_sayisi)}</Bilgi>
        <Bilgi ad="Üyelik">{tarihYaz(firma.olusturulma)}</Bilgi>
        {olcutler.map(
          ([ad, deger]) =>
            deger !== null && (
              <Bilgi key={ad} ad={ad}>
                <PuanDegeri puan={deger} />
              </Bilgi>
            ),
        )}
      </dl>
    </Bolum>
  );
}

async function Yorumlar({ firma, imlec: ham }: { firma: FirmaProfili; imlec: unknown }) {
  const imlec = imlecOku(ham);
  const { puanlar, sonraki } = await firmaPuanlariniOku({ sahipId: firma.sahip_id, imlec });
  const yol = `/firma/${firma.id}`;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">Verilen puanlar ve yorumlar</h2>
      {puanlar.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {puanlar.map((puan) => (
            <li key={puan.id} className="rounded-lg border bg-card p-4">
              <PuanKaydi puan={puan} />
            </li>
          ))}
        </ul>
      ) : (
        <BosDurum
          baslikEtiketi="h3"
          baslik={imlec ? "Daha eski puan yok" : "Henüz puan yok"}
          aciklama={
            imlec
              ? "Listenin sonuna geldiniz."
              : "Bir sipariş tamamlanıp iki taraf da puan verince burada görünür."
          }
        />
      )}
      <Sayfalar
        ad="puanlar"
        basYolu={imlec && yol}
        sonrakiYol={sonraki && `${yol}?imlec=${encodeURIComponent(sonraki)}`}
      />
    </section>
  );
}
