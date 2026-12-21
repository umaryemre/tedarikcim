import type { ReactNode } from "react";
import Link from "next/link";
import { SohbetDugmesi } from "@/components/mesaj/sohbet-dugmesi";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { FirmaBaglantisi } from "@/components/ortak/firma-baglantisi";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { paraYaz, sayiYaz, tarihYaz } from "@/lib/bicim";
import {
  gecerliDurum,
  kabulEngeli,
  kapanacaklar,
  toplamMaliyet,
  type Kapsam,
} from "@/lib/teklif/kurallar";
import type { GelenTeklif } from "@/lib/teklif/liste";
import { KararDugmeleri, type KabulOzeti } from "./karar-dugmeleri";
import { TeklifDurumuRozeti } from "./rozetler";
import {
  BELIRTILMEDI,
  EnAzAdetUyarisi,
  kalipYaz,
  numuneYaz,
  ToplamMaliyet,
} from "./teklif-degerleri";

const FIRMASIZ = "Firma bilgisi eklenmemiş";

type TabloProps = {
  kapsam: Kapsam;
  /** Bu kapsamın teklifleri, gösterilecek sırada. */
  teklifler: readonly GelenTeklif[];
  /** İlandaki bütün teklifler; kabulün hangilerini kapatacağı bundan sayılır. */
  hepsi: readonly GelenTeklif[];
  anlasilan: readonly (string | null)[];
  bugun: string;
};

type Sutun = {
  ad: string;
  /** Sayı ve tutar sütunları sağa hizalanır. */
  sayi?: boolean;
  icerik: (teklif: GelenTeklif) => ReactNode;
};

/** Tablo ve telefondaki kartlar aynı sütunları aynı sırayla gösterir. */
function sutunlar(adet: number): Sutun[] {
  return [
    {
      ad: "Birim fiyat",
      sayi: true,
      icerik: (teklif) => <span className="whitespace-nowrap">{paraYaz(teklif.birim_fiyat_kurus)}</span>,
    },
    {
      ad: "En az adet",
      sayi: true,
      icerik: (teklif) => (
        <>
          {sayiYaz(teklif.en_az_adet)}
          <EnAzAdetUyarisi enAz={teklif.en_az_adet} adet={adet} />
        </>
      ),
    },
    { ad: "Teslim süresi", sayi: true, icerik: (teklif) => `${sayiYaz(teklif.sure_gun)} gün` },
    {
      ad: "Numune",
      sayi: true,
      icerik: (teklif) => numuneYaz(teklif.numune, teklif.numune_ucreti_kurus),
    },
    { ad: "Kalıp maliyeti", sayi: true, icerik: (teklif) => kalipYaz(teklif.kalip_maliyeti_kurus) },
    {
      ad: `Toplam (${sayiYaz(adet)} adet)`,
      sayi: true,
      icerik: (teklif) => <ToplamMaliyet teklif={teklif} adet={adet} />,
    },
    { ad: "Kapora", sayi: true, icerik: (teklif) => `%${teklif.kapora_orani}` },
    { ad: "Son geçerlilik", icerik: (teklif) => tarihYaz(teklif.gecerlilik_tarihi) },
  ];
}

function kabulOzeti({ kapsam, hepsi }: TabloProps, teklif: GelenTeklif): KabulOzeti {
  const kapanan = kapanacaklar(hepsi, teklif).length;
  const parcaMi = kapsam.parcaId !== null;
  return {
    satirlar: [
      { ad: "Kapsam", deger: kapsam.ad },
      { ad: "Adet", deger: sayiYaz(kapsam.adet) },
      { ad: "Birim fiyat", deger: paraYaz(teklif.birim_fiyat_kurus) },
      { ad: "Kalıp maliyeti", deger: kalipYaz(teklif.kalip_maliyeti_kurus) },
      { ad: "Numune", deger: numuneYaz(teklif.numune, teklif.numune_ucreti_kurus) },
      { ad: "Teslim süresi", deger: `${sayiYaz(teklif.sure_gun)} gün` },
      { ad: "Toplam", deger: paraYaz(toplamMaliyet(teklif, kapsam.adet)) },
      { ad: "Kapora oranı", deger: `%${teklif.kapora_orani}` },
    ],
    sonuclar: [
      kapanan > 0
        ? parcaMi
          ? `Bu parçanın bekleyen diğer ${sayiYaz(kapanan)} teklifi reddedilir.`
          : `Bekleyen diğer ${sayiYaz(kapanan)} teklif reddedilir.`
        : parcaMi
          ? "Bu parça için bekleyen başka teklif yok."
          : "Bekleyen başka teklif yok.",
      parcaMi
        ? "Diğer parçaların teklifleri açık kalır; talebin tamamı için verilen teklifler artık kabul edilemez."
        : "İlan kapanır ve yeni teklif almaz.",
    ],
    uyari:
      teklif.en_az_adet > kapsam.adet
        ? `Firmanın en az adedi ${sayiYaz(teklif.en_az_adet)}. Anlaşma ${sayiYaz(kapsam.adet)} adet üzerinden yapılır.`
        : undefined,
  };
}

function Karar({ teklif, ...tablo }: TabloProps & { teklif: GelenTeklif }) {
  const durum = gecerliDurum(teklif, tablo.bugun);
  const engel = kabulEngeli(teklif, tablo.anlasilan, tablo.bugun);
  return (
    <div className="flex flex-col items-start gap-2">
      {durum !== "beklemede" && <TeklifDurumuRozeti durum={durum} />}
      {teklif.anlasma && (
        <Button asChild variant="outline">
          <Link href={`/anlasmalar/${teklif.anlasma.id}`}>Anlaşmayı aç</Link>
        </Button>
      )}
      {teklif.ret_nedeni && <p className="text-sm wrap-anywhere">{teklif.ret_nedeni}</p>}
      {engel === "kapsam_kapali" && (
        <p className="text-sm text-muted-foreground">
          {tablo.kapsam.parcaId === null
            ? "Bir parça için anlaşma yapıldığından kabul edilemez."
            : "Bu parça için anlaşma yapıldığından kabul edilemez."}
        </p>
      )}
      {teklif.durum === "beklemede" && (
        <KararDugmeleri
          teklifId={teklif.id}
          surum={teklif.guncellenme}
          firmaAdi={teklif.firma?.ad ?? "Teklif veren"}
          ozet={engel ? undefined : kabulOzeti(tablo, teklif)}
        />
      )}
      {(teklif.durum === "beklemede" || teklif.durum === "kabul") && (
        <SohbetDugmesi teklifId={teklif.id} kime={teklif.firma?.ad ?? "teklif veren"} />
      )}
    </div>
  );
}

function Firma({ firma }: Pick<GelenTeklif, "firma">) {
  return (
    <span className="flex flex-col items-start gap-1">
      <span className="font-semibold wrap-anywhere">
        {firma ? <FirmaBaglantisi firma={firma} /> : FIRMASIZ}
      </span>
      {firma && <span className="text-sm font-normal text-muted-foreground">{firma.sehir}</span>}
      {firma?.dogrulandi && <DogrulanmisRozeti />}
    </span>
  );
}

/** Bir kapsamın teklifleri: geniş ekranda tablo, dar ekranda aynı sırayla kartlar. */
export function KarsilastirmaTablosu(tablo: TabloProps) {
  const { kapsam, teklifler } = tablo;
  const alanlar = sutunlar(kapsam.adet);
  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border lg:block">
        <table className="w-full text-sm">
          <caption className="sr-only">{kapsam.ad} için teklifler</caption>
          <thead>
            <tr className="border-b bg-muted text-muted-foreground">
              <th scope="col" className="p-3 text-left font-medium">
                Firma
              </th>
              {alanlar.map(({ ad, sayi }) => (
                <th
                  key={ad}
                  scope="col"
                  className={sayi ? "p-3 text-right font-medium" : "p-3 text-left font-medium"}
                >
                  {ad}
                </th>
              ))}
              <th scope="col" className="p-3 text-left font-medium">
                Karar
              </th>
            </tr>
          </thead>
          {teklifler.map((teklif) => (
            <tbody key={teklif.id} className="border-b last:border-b-0">
              <tr className="align-top">
                <th scope="row" className="min-w-32 p-3 text-left">
                  <Firma firma={teklif.firma} />
                </th>
                {alanlar.map(({ ad, sayi, icerik }) => (
                  <td key={ad} className={sayi ? "p-3 text-right tabular-nums" : "p-3"}>
                    {icerik(teklif)}
                  </td>
                ))}
                <td className="p-3">
                  <Karar {...tablo} teklif={teklif} />
                </td>
              </tr>
              <tr>
                <td colSpan={alanlar.length + 2} className="px-3 pb-3 wrap-anywhere">
                  <span className="text-muted-foreground">Not:</span>{" "}
                  <span className="whitespace-pre-line">{teklif.not_metni ?? BELIRTILMEDI}</span>
                </td>
              </tr>
            </tbody>
          ))}
        </table>
      </div>

      <ul className="flex flex-col gap-4 lg:hidden">
        {teklifler.map((teklif) => (
          <li key={teklif.id}>
            <Card className="py-4 shadow-none">
              <CardContent className="flex flex-col gap-4 px-4">
                <h3 className="text-base">
                  <Firma firma={teklif.firma} />
                </h3>
                <dl className="flex flex-col divide-y">
                  {alanlar.map(({ ad, icerik }) => (
                    <div key={ad} className="flex justify-between gap-4 py-2">
                      <dt className="text-muted-foreground">{ad}</dt>
                      <dd className="flex min-w-0 flex-col items-end text-right wrap-anywhere tabular-nums">
                        {icerik(teklif)}
                      </dd>
                    </div>
                  ))}
                  <div className="flex flex-col gap-1 py-2">
                    <dt className="text-muted-foreground">Not</dt>
                    <dd className="whitespace-pre-line wrap-anywhere">
                      {teklif.not_metni ?? BELIRTILMEDI}
                    </dd>
                  </div>
                </dl>
                <Karar {...tablo} teklif={teklif} />
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
