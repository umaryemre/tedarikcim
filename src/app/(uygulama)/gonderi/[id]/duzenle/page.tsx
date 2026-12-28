import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GonderiFormu } from "@/components/gonderi/gonderi-formu";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { gunYaz } from "@/lib/bicim";
import { GONDERI_TURU_ETIKETI } from "@/lib/etiketler";
import { gonderiOku, kategorileriOku } from "@/lib/gonderi/sorgular";
import { oturumIste } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "İlanı düzenle" };

type Ozellikler = PageProps<"/gonderi/[id]/duzenle">;

export default function GonderiDuzenleSayfasi({ params }: Ozellikler) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <SayfaBasligi baslik="İlanı düzenle">
        Değişiklikler kaydedince hemen görünür. İlanın türü değiştirilemez.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} />}>
        <Icerik params={params} />
      </Suspense>
    </div>
  );
}

async function Icerik({ params }: Pick<Ozellikler, "params">) {
  const { id } = await params;
  const oturum = await oturumIste(`/gonderi/${id}/duzenle`);
  const [gonderi, kategoriler] = await Promise.all([gonderiOku(id), kategorileriOku()]);
  if (gonderi?.sahip_id !== oturum.kullaniciId || gonderi.durum === "kaldirildi") notFound();

  return (
    <>
      <p>
        <span className="text-muted-foreground">İlan türü:</span> {GONDERI_TURU_ETIKETI[gonderi.tur]}
      </p>
      <GonderiFormu kategoriler={kategoriler} bugun={gunYaz(new Date())} gonderi={gonderi} />
    </>
  );
}
