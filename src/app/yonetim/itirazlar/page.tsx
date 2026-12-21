import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ItirazDurumuRozeti } from "@/components/itiraz/rozetler";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Sekme } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { YalnizcaYonetici } from "@/components/ortak/yalnizca-yonetici";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { Button } from "@/components/ui/button";
import { zamanYaz } from "@/lib/bicim";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { ITIRAZ_NEDENI_ETIKETI, ITIRAZ_SONUCU_ETIKETI } from "@/lib/etiketler";
import type { ListedekiItiraz } from "@/lib/itiraz/liste";
import { itirazlariListele } from "@/lib/itiraz/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "İtirazlar" };

const YOL = "/yonetim/itirazlar";

export default function ItirazlarSayfasi({ searchParams }: PageProps<"/yonetim/itirazlar">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="İtirazlar">
        İtiraz açılan sipariş, karar verilene kadar durur. En uzun bekleyen önde gelir.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} etiket="İtirazlar yükleniyor…" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/yonetim/itirazlar">, "searchParams">) {
  const [oturum, { liste, imlec: ham }] = await Promise.all([oturumIste(YOL), searchParams]);
  if (!rolVarMi(oturum, "yonetici")) return <YalnizcaYonetici />;

  const kararli = liste === "kararli";
  const imlec = imlecOku(ham);
  const { itirazlar, sonraki } = await itirazlariListele({
    bolum: kararli ? "kararli" : "bekleyen",
    imlec,
  });
  return (
    <>
      <nav aria-label="İtiraz listeleri" className="flex flex-wrap gap-2">
        <Sekme ad="Karar bekleyenler" yol={YOL} etkin={!kararli} />
        <Sekme ad="Karara bağlananlar" yol={`${YOL}?liste=kararli`} etkin={kararli} />
      </nav>
      {itirazlar.length === 0 ? (
        <BosDurum
          baslik={
            imlec
              ? "Başka itiraz yok"
              : kararli
                ? "Henüz karara bağlanan itiraz yok"
                : "Karar bekleyen itiraz yok"
          }
          aciklama={
            imlec
              ? "Listenin sonuna geldiniz."
              : kararli
                ? "Verdiğiniz kararlar burada, yeniden eskiye sıralanır."
                : "Bir taraf siparişe itiraz açtığında burada görünür."
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {itirazlar.map((itiraz) => (
            <li key={itiraz.id}>
              <ItirazSatiri itiraz={itiraz} />
            </li>
          ))}
        </ul>
      )}
      {sonraki && (
        <Button asChild variant="outline" className="w-full sm:w-fit">
          <Link
            href={`${YOL}?${new URLSearchParams({ ...(kararli && { liste: "kararli" }), imlec: sonraki })}`}
          >
            Sonraki itirazlar
          </Link>
        </Button>
      )}
    </>
  );
}

function ItirazSatiri({ itiraz }: { itiraz: ListedekiItiraz }) {
  const { anlasma } = itiraz;
  const acan = itiraz.acan_id === anlasma.alici_id ? anlasma.alici_ad : anlasma.saglayici_ad;
  return (
    <Link
      href={`${YOL}/${itiraz.id}`}
      className="flex flex-col gap-2 rounded-lg border p-4 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 font-semibold wrap-anywhere">{anlasma.baslik}</span>
        <ItirazDurumuRozeti durum={itiraz.durum} />
      </span>
      <span>{ITIRAZ_NEDENI_ETIKETI[itiraz.neden]}</span>
      <span className="text-sm text-muted-foreground wrap-anywhere">
        Alıcı: {anlasma.alici_ad} · Firma: {anlasma.saglayici_ad}
      </span>
      <span className="text-sm text-muted-foreground wrap-anywhere">
        {itiraz.sonuc && itiraz.karar_zamani
          ? `${ITIRAZ_SONUCU_ETIKETI[itiraz.sonuc]}, ${zamanYaz(itiraz.karar_zamani)}`
          : `Açan: ${acan}, ${zamanYaz(itiraz.olusturulma)}`}
      </span>
    </Link>
  );
}
