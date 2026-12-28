import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Info } from "lucide-react";
import { Bilgi } from "@/components/ortak/bilgi";
import { Bolum } from "@/components/ortak/bolum";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { FirmaBaglantisi } from "@/components/ortak/firma-baglantisi";
import { SonucIletisi } from "@/components/ortak/sonuc-iletisi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { FiyatHesaplayici } from "@/components/stok/fiyat-hesaplayici";
import { FiyatTablosu } from "@/components/stok/fiyat-tablosu";
import { KatalogDisiRozeti, StokRozeti } from "@/components/stok/rozetler";
import { UrunDurumuDugmesi } from "@/components/stok/urun-durumu-dugmesi";
import { UrunKaldirmaFormu } from "@/components/yonetim/urun-kaldirma-formu";
import { Button } from "@/components/ui/button";
import { sayiYaz } from "@/lib/bicim";
import { enAzSiparis } from "@/lib/stok/kurallar";
import { urunOku } from "@/lib/stok/sorgular";
import { oturumOku, rolVarMi } from "@/lib/yetki/oturum";

type Ozellikler = PageProps<"/stok/[id]">;

export async function generateMetadata({ params }: Ozellikler): Promise<Metadata> {
  const urun = await urunOku((await params).id);
  return { title: urun?.ad ?? "Ürün bulunamadı" };
}

export default function UrunSayfasi({ params, searchParams }: Ozellikler) {
  return (
    <Suspense fallback={<Yukleniyor satir={4} etiket="Ürün yükleniyor…" />}>
      <Icerik params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const SONUC_ILETISI: Record<string, string> = {
  eklendi: "Ürün kataloğa eklendi.",
  guncellendi: "Değişiklikler kaydedildi.",
};
const KALDIRILDI = "Ürün katalogdan kaldırıldı ve toptancıya bildirildi.";

async function Icerik({ params, searchParams }: Pick<Ozellikler, "params" | "searchParams">) {
  const [{ id }, { sonuc }, oturum] = await Promise.all([params, searchParams, oturumOku()]);
  const urun = await urunOku(id);
  if (!urun) notFound();

  const { ad, birim, stok_adedi, kademeler, firma, gorsel, aktif } = urun;
  const sahibi = oturum?.kullaniciId === urun.sahip_id;
  const yonetici = oturum !== null && rolVarMi(oturum, "yonetici");
  const kaldirildi = urun.kaldirilma !== null;
  const ileti =
    yonetici && kaldirildi && sonuc === "kaldirildi"
      ? KALDIRILDI
      : sahibi && typeof sonuc === "string"
        ? SONUC_ILETISI[sonuc]
        : undefined;
  const enAz = enAzSiparis(kademeler);

  return (
    <article className="flex flex-col gap-6">
      {ileti && <SonucIletisi>{ileti}</SonucIletisi>}
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <StokRozeti stokAdedi={stok_adedi} />
          {!aktif && <KatalogDisiRozeti />}
        </div>
        <h1 className="text-3xl font-bold text-balance wrap-anywhere">{ad}</h1>
        <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <span className="wrap-anywhere">
            {firma ? (
              <>
                <FirmaBaglantisi firma={firma} />, {firma.sehir}
              </>
            ) : (
              "Firma bilgisi eklenmemiş"
            )}
          </span>
          {firma?.dogrulandi && <DogrulanmisRozeti />}
        </div>
      </header>

      {kaldirildi && (
        <p className="flex gap-2 rounded-lg border border-warning bg-warning-zemin p-4">
          <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-warning" />
          <span>
            <strong className="font-semibold">Bu ürün yönetici tarafından kaldırıldı.</strong> Katalogda
            görünmez; düzenlenemez ve geri konamaz.
            {urun.kaldirma_gerekcesi && (
              <span className="mt-1 block whitespace-pre-line wrap-anywhere">
                <strong className="font-semibold">Gerekçe:</strong> {urun.kaldirma_gerekcesi}
              </span>
            )}
          </span>
        </p>
      )}

      {/* Telefonda sıra: fotoğraf, fiyat, bilgiler. Geniş ekranda fiyat ve bilgiler sağdadır. */}
      <div className="grid gap-6 lg:grid-cols-5 lg:items-start">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-3">
          {gorsel && (
            <div className="relative aspect-3/2 overflow-hidden rounded-xl bg-secondary">
              <Image
                src={gorsel}
                alt={ad}
                fill
                preload
                sizes="(min-width: 1152px) 728px, (min-width: 1024px) 66vw, 100vw"
                className="object-cover"
              />
            </div>
          )}

          {urun.aciklama && (
            <Bolum baslik="Açıklama">
              <p className="whitespace-pre-line wrap-anywhere">{urun.aciklama}</p>
            </Bolum>
          )}

        </div>
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
          <Bolum baslik="Fiyat">
            {kademeler.length > 0 ? (
              <div className="flex flex-col gap-6">
                <FiyatTablosu kademeler={kademeler} birim={birim} />
                <FiyatHesaplayici kademeler={kademeler} birim={birim} stokAdedi={stok_adedi} />
              </div>
            ) : (
              <p>{sahibi ? "Fiyat girilmemiş. Ürünü düzenleyip fiyat ekleyin." : "Fiyat girilmemiş."}</p>
            )}
          </Bolum>

          <Bolum baslik="Ürün bilgileri">
            <dl className="grid grid-cols-2 gap-4">
              <Bilgi ad="Stok adedi">
                {sayiYaz(stok_adedi)} {birim}
              </Bilgi>
              <Bilgi ad="En az sipariş">{enAz === null ? "Belirtilmemiş" : `${sayiYaz(enAz)} ${birim}`}</Bilgi>
              <Bilgi ad="Birim">{birim}</Bilgi>
              <Bilgi ad="Kategori">{urun.kategori?.ad ?? "Kategorisiz"}</Bilgi>
            </dl>
          </Bolum>

          {sahibi && !kaldirildi && (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <Button asChild variant="outline">
                <Link href={`/stok/${id}/duzenle`}>Düzenle</Link>
              </Button>
              <UrunDurumuDugmesi urunId={id} aktif={aktif} />
            </div>
          )}

          {firma && (
            <Button asChild variant="outline" className="sm:w-fit">
              <Link href={`/stok?firma=${firma.id}`}>Toptancının bütün ürünleri</Link>
            </Button>
          )}

          {yonetici && !kaldirildi && (
            <Bolum baslik="Yönetici kararı">
              <UrunKaldirmaFormu urunId={id} />
            </Bolum>
          )}
        </div>
      </div>
    </article>
  );
}
