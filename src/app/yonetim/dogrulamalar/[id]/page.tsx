import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { KararDugmeleri } from "@/components/dogrulama/karar-dugmeleri";
import { BasvuruDurumuRozeti } from "@/components/ortak/basvuru-durumu-rozeti";
import { Bilgi } from "@/components/ortak/bilgi";
import { Bolum } from "@/components/ortak/bolum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { SonucIletisi } from "@/components/ortak/sonuc-iletisi";
import { YalnizcaYonetici } from "@/components/ortak/yalnizca-yonetici";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { SatirBaglantisi } from "@/components/yonetim/yonetim-tablosu";
import { Button } from "@/components/ui/button";
import { zamanYaz } from "@/lib/bicim";
import { basvuruOku } from "@/lib/dogrulama/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Doğrulama başvurusu" };

type Ozellikler = PageProps<"/yonetim/dogrulamalar/[id]">;

export default function BasvuruSayfasi({ params, searchParams }: Ozellikler) {
  return (
    <Suspense fallback={<Yukleniyor satir={4} etiket="Başvuru yükleniyor…" />}>
      <Icerik params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const SONUC_ILETISI: Record<string, string> = {
  onaylandi: "Başvuru onaylandı ve başvurana bildirildi.",
  reddedildi: "Başvuru reddedildi ve gerekçesi başvurana bildirildi.",
};

async function Icerik({ params, searchParams }: Ozellikler) {
  const [{ id }, { sonuc }] = await Promise.all([params, searchParams]);
  const oturum = await oturumIste(`/yonetim/dogrulamalar/${id}`);
  if (!rolVarMi(oturum, "yonetici")) return <YalnizcaYonetici />;
  const basvuru = await basvuruOku(id);
  if (!basvuru) notFound();
  const { firma, basvuran } = basvuru;

  const ileti = typeof sonuc === "string" ? SONUC_ILETISI[sonuc] : undefined;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {ileti && <SonucIletisi>{ileti}</SonucIletisi>}
      <div className="flex flex-col items-start gap-3">
        <SayfaBasligi baslik={firma.ad}>
          Vergi levhasındaki ad ve numarayı başvuruyla karşılaştırın.
        </SayfaBasligi>
        <BasvuruDurumuRozeti durum={basvuru.durum} />
      </div>
      <Bolum baslik="Başvuru">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Bilgi ad="Vergi numarası">{basvuru.vergi_no}</Bilgi>
          <Bilgi ad="Vergi dairesi">{basvuru.vergi_dairesi}</Bilgi>
          <Bilgi ad="Şehir">{firma.sehir}</Bilgi>
          <Bilgi ad="Başvuran">
            <SatirBaglantisi yol={`/yonetim/kullanicilar/${basvuran.id}`}>
              {basvuran.ad_soyad || "Ad yazılmamış"}
            </SatirBaglantisi>
          </Bilgi>
          <Bilgi ad="Başvuru zamanı">{zamanYaz(basvuru.olusturulma)}</Bilgi>
          {basvuru.karar_zamani && <Bilgi ad="Karar zamanı">{zamanYaz(basvuru.karar_zamani)}</Bilgi>}
        </dl>
        {basvuru.ret_gerekcesi && (
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold">Ret gerekçesi</h3>
            <p className="whitespace-pre-line wrap-anywhere">{basvuru.ret_gerekcesi}</p>
          </div>
        )}
        <Button asChild variant="outline" className="w-full sm:w-fit">
          <a href={`/dogrulama/levha/${basvuru.id}`} target="_blank" rel="noreferrer">
            Vergi levhasını aç
          </a>
        </Button>
      </Bolum>
      {basvuru.durum === "beklemede" && (
        <Bolum baslik="Karar">
          {basvuran.id === oturum.kullaniciId ? (
            <p>Bu başvuru size ait; kararı başka bir yönetici vermelidir.</p>
          ) : (
            <KararDugmeleri basvuruId={basvuru.id} firmaAdi={firma.ad} />
          )}
        </Bolum>
      )}
      <Button asChild variant="ghost" className="w-full sm:w-fit">
        <Link href="/yonetim/dogrulamalar">Başvurulara dön</Link>
      </Button>
    </div>
  );
}
