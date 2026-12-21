import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { X } from "lucide-react";
import { GonderiListesiIskeleti } from "@/components/gonderi/gonderi-karti";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Sayfalar, Sekme } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { UrunListesi } from "@/components/stok/urun-karti";
import { Button } from "@/components/ui/button";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { katalogFirmasiOku, katalogOku } from "@/lib/stok/sorgular";
import { oturumOku, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = {
  title: "Toptan stok",
  description: "Toptancıların stoktaki ürünleri ve adede göre fiyatları.",
};

const YOL = "/stok";
const BENIM = "benim";

export default function StokSayfasi({ searchParams }: PageProps<"/stok">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="Toptan stok">
        Toptancıların stoktaki ürünleri. Adet arttıkça birim fiyat düşebilir.
      </SayfaBasligi>
      <Suspense fallback={<GonderiListesiIskeleti etiket="Ürünler yükleniyor…" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/stok">, "searchParams">) {
  const [oturum, parametreler] = await Promise.all([oturumOku(), searchParams]);
  const toptanci = oturum !== null && rolVarMi(oturum, "toptanci");
  const benim = toptanci && parametreler.liste === BENIM;
  const firma = benim ? null : await katalogFirmasiOku(parametreler.firma);
  const imlec = imlecOku(parametreler.imlec);
  const { urunler, sonraki } = await katalogOku({
    imlec,
    sahipId: benim ? oturum.kullaniciId : firma?.sahip_id,
    pasifler: benim,
  });

  const adres = (sonrakiImlec?: string) => {
    const degerler = new URLSearchParams({
      ...(benim ? { liste: BENIM } : {}),
      ...(firma ? { firma: firma.id } : {}),
      ...(sonrakiImlec ? { imlec: sonrakiImlec } : {}),
    }).toString();
    return degerler ? `${YOL}?${degerler}` : YOL;
  };
  const urunEkle = (
    <Button asChild>
      <Link href="/stok/yeni">Ürün ekle</Link>
    </Button>
  );
  const bos = urunler.length === 0;

  return (
    <>
      {toptanci && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Liste" className="flex flex-wrap gap-2">
            <Sekme ad="Tüm ürünler" yol={YOL} etkin={!benim && !firma} />
            <Sekme ad="Ürünlerim" yol={`${YOL}?liste=${BENIM}`} etkin={benim} />
          </nav>
          {!(benim && bos) && urunEkle}
        </div>
      )}
      {firma && (
        <div className="flex">
          <Button asChild variant="secondary" className="h-auto min-h-11 max-w-full whitespace-normal">
            <Link href={YOL}>
              <span className="min-w-0 wrap-anywhere">Toptancı: {firma.ad}</span>
              <X aria-hidden />
              <span className="sr-only">filtresini kaldır</span>
            </Link>
          </Button>
        </div>
      )}
      {!bos ? (
        <UrunListesi urunler={urunler} />
      ) : imlec ? (
        <BosDurum
          baslik="Daha eski ürün yok"
          aciklama="Listenin sonuna geldiniz. En yeni ürünler listenin başındadır."
        />
      ) : benim ? (
        <BosDurum
          baslik="Kataloğunuz boş"
          aciklama="Stoktaki ürünlerinizi fiyat kademeleriyle ekleyin; alıcılar burada görür."
          eylem={urunEkle}
        />
      ) : firma ? (
        <BosDurum
          baslik="Bu firmanın katalogda ürünü yok"
          aciklama="Diğer toptancıların ürünlerine bakabilirsiniz."
          eylem={
            <Button asChild variant="outline">
              <Link href={YOL}>Bütün ürünleri göster</Link>
            </Button>
          }
        />
      ) : (
        <BosDurum
          baslik="Katalogda henüz ürün yok"
          aciklama="Toptancılar ürün ekledikçe burada görünür. Aradığınızı akışta talep olarak da açabilirsiniz."
          eylem={
            <Button asChild variant="outline">
              <Link href="/akis">Akışa git</Link>
            </Button>
          }
        />
      )}
      <Sayfalar ad="ürünler" basYolu={imlec && adres()} sonrakiYol={sonraki && adres(sonraki)} />
    </>
  );
}
