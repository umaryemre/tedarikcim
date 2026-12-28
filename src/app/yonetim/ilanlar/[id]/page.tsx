import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GonderiDurumuRozeti, GonderiTuruRozeti } from "@/components/gonderi/rozetler";
import { Bilgi } from "@/components/ortak/bilgi";
import { Bolum } from "@/components/ortak/bolum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { SonucIletisi } from "@/components/ortak/sonuc-iletisi";
import { YalnizcaYonetici } from "@/components/ortak/yalnizca-yonetici";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { Button } from "@/components/ui/button";
import { IlanKararFormu } from "@/components/yonetim/ilan-karar-formu";
import { SikayetDurumuRozeti } from "@/components/yonetim/sikayet-durumu-rozeti";
import { SatirBaglantisi } from "@/components/yonetim/yonetim-tablosu";
import { tarihYaz, zamanYaz } from "@/lib/bicim";
import { SIKAYET_NEDENI_ETIKETI } from "@/lib/etiketler";
import { EN_COK_SIKAYET, type IlanSikayeti } from "@/lib/yonetim/liste";
import { ilanDosyasiOku } from "@/lib/yonetim/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "İlan denetimi" };

type Ozellikler = PageProps<"/yonetim/ilanlar/[id]">;

export default function IlanDenetimiSayfasi({ params, searchParams }: Ozellikler) {
  return (
    <Suspense fallback={<Yukleniyor satir={5} etiket="İlan yükleniyor…" />}>
      <Icerik params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const SONUC_ILETISI: Record<string, string> = {
  kaldir: "İlan yayından kaldırıldı ve gerekçesi sahibine bildirildi.",
  yersiz: "Şikâyetler yersiz bulundu ve kapatıldı.",
};

async function Icerik({ params, searchParams }: Ozellikler) {
  const [{ id }, { sonuc }] = await Promise.all([params, searchParams]);
  const oturum = await oturumIste(`/yonetim/ilanlar/${id}`);
  if (!rolVarMi(oturum, "yonetici")) return <YalnizcaYonetici />;
  const dosya = await ilanDosyasiOku(id);
  if (!dosya) notFound();

  const { gonderi, sikayetler, sahip } = dosya;
  // Liste yeniden eskiyedir; ilk bekleyen şikâyet en yenisidir.
  const sonSikayet = sikayetler.find(({ durum }) => durum === "yeni")?.olusturulma ?? null;
  const ileti = typeof sonuc === "string" ? SONUC_ILETISI[sonuc] : undefined;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {ileti && <SonucIletisi>{ileti}</SonucIletisi>}
      <div className="flex flex-col items-start gap-3">
        <SayfaBasligi baslik={gonderi.baslik} />
        <div className="flex flex-wrap gap-2">
          <GonderiTuruRozeti tur={gonderi.tur} />
          <GonderiDurumuRozeti durum={gonderi.durum} />
        </div>
      </div>

      <Bolum baslik={`Şikâyetler (${sikayetler.length})`}>
        {sikayetler.length === EN_COK_SIKAYET && (
          <p className="text-muted-foreground">En yeni {EN_COK_SIKAYET} şikâyet gösteriliyor.</p>
        )}
        {sikayetler.length === 0 ? (
          <p>Bu ilan hiç şikâyet edilmemiş.</p>
        ) : (
          <ul className="flex flex-col divide-y">
            {sikayetler.map((sikayet) => (
              <li key={sikayet.id} className="py-4 first:pt-0 last:pb-0">
                <Sikayet sikayet={sikayet} />
              </li>
            ))}
          </ul>
        )}
      </Bolum>

      <Bolum baslik="İlan">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Bilgi ad="Sahibi">
            <SatirBaglantisi yol={`/yonetim/kullanicilar/${gonderi.sahip_id}`}>
              {gonderi.firma?.ad ?? (sahip?.ad_soyad || "Ad yazılmamış")}
            </SatirBaglantisi>
          </Bilgi>
          <Bilgi ad="Yayın tarihi">{tarihYaz(gonderi.olusturulma)}</Bilgi>
        </dl>
        <p className="whitespace-pre-line wrap-anywhere">{gonderi.aciklama || "Açıklama yazılmamış."}</p>
        <Button asChild variant="outline" className="w-full sm:w-fit">
          <Link href={`/gonderi/${gonderi.id}`}>İlanın sayfasını aç</Link>
        </Button>
      </Bolum>

      <Bolum baslik="Karar">
        {gonderi.durum === "kaldirildi" ? (
          <>
            <p>
              Bu ilan kaldırıldı{gonderi.kaldirilma && `: ${zamanYaz(gonderi.kaldirilma)}`}. Karar geri
              alınamaz.
            </p>
            {gonderi.kaldirma_gerekcesi && (
              <p className="whitespace-pre-line wrap-anywhere">
                <strong className="font-semibold">Gerekçe:</strong> {gonderi.kaldirma_gerekcesi}
              </p>
            )}
          </>
        ) : (
          <IlanKararFormu
            key={sonSikayet}
            gonderiId={gonderi.id}
            sonSikayet={gonderi.sahip_id === oturum.kullaniciId ? null : sonSikayet}
          />
        )}
      </Bolum>

      <Button asChild variant="ghost" className="w-full sm:w-fit">
        <Link href="/yonetim/ilanlar">Şikâyetlere dön</Link>
      </Button>
    </div>
  );
}

function Sikayet({ sikayet }: { sikayet: IlanSikayeti }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{SIKAYET_NEDENI_ETIKETI[sikayet.neden]}</h3>
        <SikayetDurumuRozeti durum={sikayet.durum} />
      </div>
      {sikayet.aciklama && (
        <p className="whitespace-pre-line wrap-anywhere">{sikayet.aciklama}</p>
      )}
      <p className="text-sm text-muted-foreground wrap-anywhere">
        {sikayet.eden.ad_soyad || "Ad yazılmamış"}, {zamanYaz(sikayet.olusturulma)}
      </p>
      {sikayet.karar_gerekcesi && (
        <p className="whitespace-pre-line wrap-anywhere">
          <strong className="font-semibold">Karar gerekçesi:</strong> {sikayet.karar_gerekcesi}
        </p>
      )}
    </div>
  );
}
