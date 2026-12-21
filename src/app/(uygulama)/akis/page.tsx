import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cn } from "cn";
import { GonderiListesi, GonderiListesiIskeleti } from "@/components/gonderi/gonderi-karti";
import { BosDurum } from "@/components/ortak/bos-durum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Button } from "@/components/ui/button";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { acilabilirTurler } from "@/lib/gonderi/kurallar";
import { akisOku } from "@/lib/gonderi/sorgular";
import { oturumOku } from "@/lib/yetki/oturum";

export const metadata: Metadata = {
  title: "Akış",
  description: "Üretim talepleri, toptan alım talepleri ve toptan stok ilanları.",
};

const YOL = "/akis";
const BENIM = "benim";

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
  const [oturum, { liste, imlec: hamImlec }] = await Promise.all([oturumOku(), searchParams]);
  const ilanAcabilir = oturum !== null && acilabilirTurler(oturum.roller).length > 0;
  const sahipId = ilanAcabilir && liste === BENIM ? oturum.kullaniciId : undefined;
  const imlec = imlecOku(hamImlec);
  const { gonderiler, sonraki } = await akisOku(imlec, sahipId);

  const adres = (sonrakiImlec?: string) => {
    const degerler = new URLSearchParams({
      ...(sahipId ? { liste: BENIM } : {}),
      ...(sonrakiImlec ? { imlec: sonrakiImlec } : {}),
    }).toString();
    return degerler ? `${YOL}?${degerler}` : YOL;
  };
  const ilanAc = (
    <Button asChild>
      <Link href="/gonderi/yeni">İlan aç</Link>
    </Button>
  );

  return (
    <>
      {ilanAcabilir && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Liste" className="flex flex-wrap gap-2">
            <Sekme ad="Tüm ilanlar" yol={YOL} etkin={!sahipId} />
            <Sekme ad="İlanlarım" yol={`${YOL}?liste=${BENIM}`} etkin={Boolean(sahipId)} />
          </nav>
          {gonderiler.length > 0 && ilanAc}
        </div>
      )}
      {gonderiler.length > 0 ? (
        <GonderiListesi gonderiler={gonderiler} />
      ) : imlec ? (
        <BosDurum
          baslik="Daha eski ilan yok"
          aciklama="Listenin sonuna geldiniz. En yeni ilanlar listenin başındadır."
        />
      ) : sahipId ? (
        <BosDurum
          baslik="Henüz ilan açmadınız"
          aciklama="Açtığınız ilanlar, kapattıklarınızla birlikte burada durur."
          eylem={ilanAc}
        />
      ) : (
        <BosDurum
          baslik="Henüz ilan yok"
          aciklama="Yeni talepler ve stok ilanları yayınlandığında burada görünür."
          eylem={ilanAcabilir && ilanAc}
        />
      )}
      {(imlec || sonraki) && (
        <nav aria-label="Sayfalar" className="flex flex-col gap-2 sm:flex-row">
          {imlec && (
            <Button asChild variant="outline">
              <Link href={adres()}>En yeni ilanlar</Link>
            </Button>
          )}
          {sonraki && (
            <Button asChild variant="outline">
              <Link href={adres(sonraki)}>Daha eski ilanlar</Link>
            </Button>
          )}
        </nav>
      )}
    </>
  );
}

function Sekme({ ad, yol, etkin }: { ad: string; yol: string; etkin: boolean }) {
  return (
    <Link
      href={yol}
      aria-current={etkin ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center rounded-md border px-3 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        etkin && "border-primary text-primary underline underline-offset-4",
      )}
    >
      {ad}
    </Link>
  );
}
