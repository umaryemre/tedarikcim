import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { UrunFormu } from "@/components/stok/urun-formu";
import { kategorileriOku } from "@/lib/gonderi/sorgular";
import { urunOku } from "@/lib/stok/sorgular";
import { oturumIste } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Ürünü düzenle" };

type Ozellikler = PageProps<"/stok/[id]/duzenle">;

export default function UrunDuzenleSayfasi({ params }: Ozellikler) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <SayfaBasligi baslik="Ürünü düzenle">Değişiklikler kaydedince hemen görünür.</SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} />}>
        <Icerik params={params} />
      </Suspense>
    </div>
  );
}

async function Icerik({ params }: Pick<Ozellikler, "params">) {
  const { id } = await params;
  const oturum = await oturumIste(`/stok/${id}/duzenle`);
  const [urun, kategoriler] = await Promise.all([urunOku(id), kategorileriOku()]);
  if (urun?.sahip_id !== oturum.kullaniciId || urun.kaldirilma) notFound();
  return <UrunFormu kategoriler={kategoriler} urun={urun} />;
}
