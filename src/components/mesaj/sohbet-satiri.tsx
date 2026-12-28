import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Rozet } from "@/components/ortak/rozet";
import { zamanYaz } from "@/lib/bicim";
import { sayacYaz } from "@/lib/bildirim/metin";
import type { ListedekiSohbet } from "@/lib/mesaj/liste";

/** "Mesajlar" listesindeki sohbet: karşı taraf, konu, son mesaj, okunmamış sayısı. */
export function SohbetSatiri({
  sohbet,
  kullaniciId,
}: {
  sohbet: ListedekiSohbet;
  kullaniciId: string;
}) {
  const karsiAd =
    (sohbet.alici_id === kullaniciId ? sohbet.saglayici_ad : sohbet.alici_ad) || "Karşı taraf";
  return (
    <Link
      href={`/mesajlar/${sohbet.id}`}
      className="flex flex-col gap-1 rounded-lg border bg-card p-4 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold wrap-anywhere">{karsiAd}</span>
        {sohbet.okunmamis > 0 && (
          <Rozet simge={MessageCircle} className="bg-primary-zemin text-primary">
            {`${sayacYaz(sohbet.okunmamis)} okunmamış`}
          </Rozet>
        )}
      </span>
      <span className="wrap-anywhere">
        {sohbet.baslik}
        {sohbet.parca_ad && ` · ${sohbet.parca_ad}`}
      </span>
      {sohbet.son && (
        <span className="line-clamp-2 text-muted-foreground wrap-anywhere">
          {sohbet.son.gonderen_id === kullaniciId && "Siz: "}
          {sohbet.son.icerik}
        </span>
      )}
      {sohbet.son_mesaj_zamani && (
        <time dateTime={sohbet.son_mesaj_zamani} className="text-sm text-muted-foreground">
          {zamanYaz(sohbet.son_mesaj_zamani)}
        </time>
      )}
    </Link>
  );
}
