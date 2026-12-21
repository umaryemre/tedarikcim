import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cn } from "cn";
import { Lock } from "lucide-react";
import { z } from "zod";
import { KararDugmeleri } from "@/components/dogrulama/karar-dugmeleri";
import { BasvuruDurumuRozeti } from "@/components/ortak/basvuru-durumu-rozeti";
import { BosDurum } from "@/components/ortak/bos-durum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { tarihYaz } from "@/lib/bicim";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { basvurulariListele, type Basvuru } from "@/lib/dogrulama/sorgular";
import { BASVURU_DURUMU_ETIKETI } from "@/lib/etiketler";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Doğrulama başvuruları" };

const YOL = "/yonetim/dogrulamalar";
const DURUMLAR = ["beklemede", "onaylandi", "reddedildi"] as const;
const durumSemasi = z.enum(DURUMLAR).catch("beklemede");

export default function DogrulamalarSayfasi({ searchParams }: PageProps<"/yonetim/dogrulamalar">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="Doğrulama başvuruları">
        Vergi levhasındaki ad ve numarayı başvuruyla karşılaştırın.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/yonetim/dogrulamalar">, "searchParams">) {
  const oturum = await oturumIste(YOL);
  if (!rolVarMi(oturum, "yonetici")) {
    return (
      <BosDurum
        simge={Lock}
        baslik="Bu sayfa yalnızca yöneticiler içindir"
        aciklama="Hesabınızın bu sayfayı görme yetkisi yok."
        eylem={
          <Button asChild>
            <Link href="/profil">Profile git</Link>
          </Button>
        }
      />
    );
  }

  const { durum: hamDurum, imlec } = await searchParams;
  const durum = durumSemasi.parse(hamDurum);
  const { basvurular, sonraki } = await basvurulariListele(durum, imlecOku(imlec));

  return (
    <>
      <nav aria-label="Başvuru durumu" className="flex flex-wrap gap-2">
        {DURUMLAR.map((secenek) => (
          <Link
            key={secenek}
            href={`${YOL}?durum=${secenek}`}
            aria-current={secenek === durum ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-md border px-3 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
              secenek === durum && "border-primary text-primary underline underline-offset-4",
            )}
          >
            {BASVURU_DURUMU_ETIKETI[secenek]}
          </Link>
        ))}
      </nav>
      {basvurular.length === 0 ? (
        <BosDurum
          baslik="Bu durumda başvuru yok"
          aciklama="Yeni başvurular geldiğinde burada, eskiden yeniye sıralanır."
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {basvurular.map((basvuru) => (
            <li key={basvuru.id}>
              <BasvuruKarti basvuru={basvuru} />
            </li>
          ))}
        </ul>
      )}
      {sonraki && (
        <Button asChild variant="outline" className="w-full sm:w-fit">
          <Link href={`${YOL}?${new URLSearchParams({ durum, imlec: sonraki })}`}>
            Sonraki başvurular
          </Link>
        </Button>
      )}
    </>
  );
}

function BasvuruKarti({ basvuru }: { basvuru: Basvuru }) {
  const bilgiler = [
    ["Başvuran", basvuru.basvuran.ad_soyad || "Ad yazılmamış"],
    ["Şehir", basvuru.firma.sehir],
    ["Vergi numarası", basvuru.vergi_no],
    ["Vergi dairesi", basvuru.vergi_dairesi],
    ["Başvuru tarihi", tarihYaz(basvuru.olusturulma)],
    ...(basvuru.karar_zamani ? [["Karar tarihi", tarihYaz(basvuru.karar_zamani)]] : []),
  ];
  return (
    <Card className="shadow-none">
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold break-words">{basvuru.firma.ad}</h2>
          <BasvuruDurumuRozeti durum={basvuru.durum} />
        </div>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {bilgiler.map(([ad, deger]) => (
            <div key={ad} className="min-w-0">
              <dt className="text-sm text-muted-foreground">{ad}</dt>
              <dd className="break-words">{deger}</dd>
            </div>
          ))}
        </dl>
        {basvuru.ret_gerekcesi && (
          <p className="break-words whitespace-pre-line">
            <strong className="font-semibold">Ret gerekçesi:</strong> {basvuru.ret_gerekcesi}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <a href={`/dogrulama/levha/${basvuru.id}`} target="_blank" rel="noreferrer">
              Vergi levhasını aç
            </a>
          </Button>
          {basvuru.durum === "beklemede" && (
            <KararDugmeleri basvuruId={basvuru.id} firmaAdi={basvuru.firma.ad} />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
