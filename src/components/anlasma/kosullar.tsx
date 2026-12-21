import Link from "next/link";
import { Bilgi } from "@/components/ortak/bilgi";
import { Bolum } from "@/components/ortak/bolum";
import { kalipYaz, numuneYaz } from "@/components/teklif/teklif-degerleri";
import { Button } from "@/components/ui/button";
import type { Taraf } from "@/lib/anlasma/kurallar";
import type { AnlasmaAyrintisi } from "@/lib/anlasma/liste";
import { paraYaz, sayiYaz, tarihYaz } from "@/lib/bicim";
import { toplamMaliyet } from "@/lib/teklif/kurallar";

/** Anlaşma anında sabitlenen koşullar; ilan sonradan değişse de bunlar değişmez. Yönetici ekranında `ben` null olur. */
export function Kosullar({ anlasma, ben }: { anlasma: AnlasmaAyrintisi; ben: Taraf | null }) {
  const aciklama = [anlasma.parca_aciklamasi, anlasma.talep_aciklamasi].filter(Boolean).join("\n\n");
  return (
    <Bolum baslik="Anlaşma koşulları">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {anlasma.parca_ad && <Bilgi ad="Parça">{anlasma.parca_ad}</Bilgi>}
        <Bilgi ad="Adet">{sayiYaz(anlasma.adet)}</Bilgi>
        <Bilgi ad="Birim fiyat">{paraYaz(anlasma.birim_fiyat_kurus)}</Bilgi>
        <Bilgi ad="Kalıp maliyeti">{kalipYaz(anlasma.teklif.kalip_maliyeti_kurus)}</Bilgi>
        <Bilgi ad="Numune">
          {numuneYaz(anlasma.numune, anlasma.teklif.numune_ucreti_kurus)}
        </Bilgi>
        <Bilgi ad="Toplam">{paraYaz(toplamMaliyet(anlasma, anlasma.adet))}</Bilgi>
        <Bilgi ad="Teslim süresi">{sayiYaz(anlasma.teklif.sure_gun)} gün</Bilgi>
        <Bilgi ad="Anlaşma tarihi">{tarihYaz(anlasma.olusturulma)}</Bilgi>
      </dl>
      {anlasma.teklif.not_metni && (
        <dl>
          <Bilgi ad="Teklif notu">
            <span className="whitespace-pre-line">{anlasma.teklif.not_metni}</span>
          </Bilgi>
        </dl>
      )}
      {aciklama && (
        <dl>
          <Bilgi ad="Talebin anlaşma anındaki açıklaması">
            <span className="whitespace-pre-line">{aciklama}</span>
          </Bilgi>
        </dl>
      )}
      {ben === "alici" && (
        <Button asChild variant="outline" className="w-full sm:w-fit">
          <Link href={`/gonderi/${anlasma.gonderi_id}`}>
            {anlasma.durum === "iptal" ? "İlana gidip yeniden teklif alın" : "İlanı aç"}
          </Link>
        </Button>
      )}
    </Bolum>
  );
}
