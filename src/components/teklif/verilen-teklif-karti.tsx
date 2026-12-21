import Link from "next/link";
import { SohbetDugmesi } from "@/components/mesaj/sohbet-dugmesi";
import { Bilgi } from "@/components/ortak/bilgi";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { paraYaz, sayiYaz, tarihYaz } from "@/lib/bicim";
import { gecerliDurum, TAMAMI } from "@/lib/teklif/kurallar";
import type { VerilenTeklif } from "@/lib/teklif/liste";
import { GeriCekDugmesi } from "./geri-cek-dugmesi";
import { TeklifDurumuRozeti } from "./rozetler";
import { ToplamMaliyet } from "./teklif-degerleri";

/** "Verdiğim teklifler" listesindeki teklif. Yönetici ilanı kaldırdıysa ilan okunamaz. */
export function VerilenTeklifKarti({ teklif, bugun }: { teklif: VerilenTeklif; bugun: string }) {
  const { gonderi, parca } = teklif;
  const durum = gecerliDurum(teklif, bugun);
  const baslik = gonderi?.baslik ?? "Kaldırılmış ilan";
  const adet = parca?.adet ?? gonderi?.adet;
  return (
    <Card className="h-full py-4 shadow-none">
      <CardContent className="flex h-full flex-col gap-4 px-4">
        <div className="flex flex-col gap-2">
          <TeklifDurumuRozeti durum={durum} />
          <h2 className="text-lg font-semibold wrap-anywhere">
            {gonderi ? (
              <Link
                href={`/gonderi/${gonderi.id}`}
                className="rounded-md outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                {baslik}
              </Link>
            ) : (
              baslik
            )}
          </h2>
          <p className="text-muted-foreground wrap-anywhere">
            {parca ? `Parça: ${parca.ad}` : TAMAMI}
            {adet !== undefined && ` · ${sayiYaz(adet)} adet`}
          </p>
        </div>
        {durum === "suresi_doldu" && teklif.durum === "beklemede" && (
          <p className="text-sm">
            Süresi dolduğu için kabul edilemez. Düzenleyip tarihi uzatabilirsiniz.
          </p>
        )}
        {teklif.ret_nedeni && (
          <p className="text-sm wrap-anywhere">
            <span className="text-muted-foreground">Ret nedeni:</span> {teklif.ret_nedeni}
          </p>
        )}
        <dl className="grid grid-cols-2 gap-4">
          <Bilgi ad="Birim fiyat">{paraYaz(teklif.birim_fiyat_kurus)}</Bilgi>
          <Bilgi ad="Toplam">
            {adet === undefined ? "Hesaplanamıyor" : <ToplamMaliyet teklif={teklif} adet={adet} />}
          </Bilgi>
          <Bilgi ad="Teslim süresi">{sayiYaz(teklif.sure_gun)} gün</Bilgi>
          <Bilgi ad="Son geçerlilik">{tarihYaz(teklif.gecerlilik_tarihi)}</Bilgi>
        </dl>
        {teklif.anlasma && (
          <Button asChild variant="outline" className="mt-auto w-full sm:w-fit">
            <Link href={`/anlasmalar/${teklif.anlasma.id}`}>
              Anlaşmayı aç<span className="sr-only">: {baslik}</span>
            </Link>
          </Button>
        )}
        {teklif.durum === "beklemede" && (
          <div className="mt-auto flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href={`/tekliflerim/${teklif.id}/duzenle`}>
                Düzenle<span className="sr-only">: {baslik}</span>
              </Link>
            </Button>
            <GeriCekDugmesi teklifId={teklif.id} ilan={baslik} />
          </div>
        )}
        {(teklif.durum === "beklemede" || teklif.durum === "kabul") && (
          <SohbetDugmesi teklifId={teklif.id} kime={`alıcı, ${baslik}`} />
        )}
      </CardContent>
    </Card>
  );
}
