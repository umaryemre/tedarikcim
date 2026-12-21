import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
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
import { Button } from "@/components/ui/button";
import { sayiYaz } from "@/lib/bicim";
import { enAzSiparis } from "@/lib/stok/kurallar";
import { urunOku } from "@/lib/stok/sorgular";
import { oturumOku } from "@/lib/yetki/oturum";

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

async function Icerik({ params, searchParams }: Pick<Ozellikler, "params" | "searchParams">) {
  const [{ id }, { sonuc }, oturum] = await Promise.all([params, searchParams, oturumOku()]);
  const urun = await urunOku(id);
  if (!urun) notFound();

  const { ad, birim, stok_adedi, kademeler, firma, gorsel, aktif } = urun;
  const sahibi = oturum?.kullaniciId === urun.sahip_id;
  const ileti = sahibi && typeof sonuc === "string" ? SONUC_ILETISI[sonuc] : undefined;
  const enAz = enAzSiparis(kademeler);

  return (
    <article className="flex max-w-3xl flex-col gap-6">
      {ileti && <SonucIletisi>{ileti}</SonucIletisi>}
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <StokRozeti stokAdedi={stok_adedi} />
          {!aktif && <KatalogDisiRozeti />}
        </div>
        <h1 className="text-2xl font-semibold text-balance wrap-anywhere">{ad}</h1>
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

      {sahibi && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <Button asChild variant="outline">
            <Link href={`/stok/${id}/duzenle`}>Düzenle</Link>
          </Button>
          <UrunDurumuDugmesi urunId={id} aktif={aktif} />
        </div>
      )}

      {gorsel && (
        <div className="relative aspect-video overflow-hidden rounded-lg border bg-muted">
          <Image
            src={gorsel}
            alt={ad}
            fill
            preload
            sizes="(min-width: 768px) 768px, 100vw"
            className="object-contain"
          />
        </div>
      )}

      <Bolum baslik="Ürün bilgileri">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Bilgi ad="Stok adedi">
            {sayiYaz(stok_adedi)} {birim}
          </Bilgi>
          <Bilgi ad="En az sipariş">{enAz === null ? "Belirtilmemiş" : `${sayiYaz(enAz)} ${birim}`}</Bilgi>
          <Bilgi ad="Birim">{birim}</Bilgi>
          <Bilgi ad="Kategori">{urun.kategori?.ad ?? "Kategorisiz"}</Bilgi>
        </dl>
      </Bolum>

      <Bolum baslik="Fiyat">
        {kademeler.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2">
            <FiyatTablosu kademeler={kademeler} birim={birim} />
            <FiyatHesaplayici kademeler={kademeler} birim={birim} stokAdedi={stok_adedi} />
          </div>
        ) : (
          <p>{sahibi ? "Fiyat girilmemiş. Ürünü düzenleyip fiyat ekleyin." : "Fiyat girilmemiş."}</p>
        )}
      </Bolum>

      {urun.aciklama && (
        <Bolum baslik="Açıklama">
          <p className="whitespace-pre-line wrap-anywhere">{urun.aciklama}</p>
        </Bolum>
      )}

      {firma && (
        <Button asChild variant="outline" className="sm:w-fit">
          <Link href={`/stok?firma=${firma.id}`}>Toptancının bütün ürünleri</Link>
        </Button>
      )}
    </article>
  );
}
