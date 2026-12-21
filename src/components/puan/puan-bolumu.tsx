import { Bolum } from "@/components/ortak/bolum";
import type { Taraf } from "@/lib/anlasma/kurallar";
import type { AnlasmaAyrintisi } from "@/lib/anlasma/liste";
import { tarihYaz } from "@/lib/bicim";
import { PUAN_SURESI_GUN, puanDurumu } from "@/lib/puan/kurallar";
import type { anlasmaPuanlariniOku } from "@/lib/puan/sorgular";
import { PuanFormu } from "./puan-formu";
import { PuanKaydi } from "./puan-kaydi";

/** Tamamlanan siparişte karşılıklı puan. Karşı tarafın puanı ancak açılınca gelir. */
export function PuanBolumu({
  anlasma,
  ben,
  puanlar: { benim, karsi },
}: {
  anlasma: AnlasmaAyrintisi;
  ben: Taraf;
  puanlar: Awaited<ReturnType<typeof anlasmaPuanlariniOku>>;
}) {
  const durum = puanDurumu({
    durum: anlasma.durum,
    puanBitis: anlasma.puan_bitis,
    verildi: benim !== null,
    simdi: new Date(),
  });
  if (durum === "kapali" || !anlasma.puan_bitis) return null;
  const karsiAd = ben === "alici" ? anlasma.saglayici_ad : anlasma.alici_ad;
  const bitis = tarihYaz(anlasma.puan_bitis);

  return (
    <Bolum baslik="Puanlama">
      {durum === "verilebilir" && (
        <>
          <p className="wrap-anywhere">
            {karsiAd} ile çalışmanızı değerlendirin. Son gün: {bitis}.
          </p>
          <p className="text-muted-foreground">
            İki taraf da puan verene ya da {PUAN_SURESI_GUN} gün dolana kadar hiçbir puan görünmez.
          </p>
          <PuanFormu anlasmaId={anlasma.id} ben={ben} />
        </>
      )}
      {durum === "suresi_doldu" && (
        <p className="text-muted-foreground">Puan verme süresi {bitis} tarihinde doldu.</p>
      )}
      {benim && <PuanKaydi baslik="Verdiğiniz puan" puan={benim} />}
      {karsi ? (
        <PuanKaydi baslik="Size verilen puan" puan={karsi} />
      ) : (
        benim && (
          <p className="text-muted-foreground">
            {benim.acik
              ? "Karşı taraf puan vermedi."
              : `Puanınız gizli. Karşı taraf da puan verince ya da ${bitis} tarihinde açılır.`}
          </p>
        )
      )}
    </Bolum>
  );
}
