import { Info } from "lucide-react";
import { Bilgi } from "@/components/ortak/bilgi";
import { Bolum } from "@/components/ortak/bolum";
import { Button } from "@/components/ui/button";
import { kaporaSonucu } from "@/lib/anlasma/kurallar";
import type { AnlasmaAyrintisi } from "@/lib/anlasma/liste";
import { paraYaz, tarihYaz } from "@/lib/bicim";
import { KaporaSonucuRozeti } from "./rozetler";

/** Kapora adımında her zaman görünür. */
export function ParaNotu() {
  return (
    <p className="flex gap-2 rounded-lg border bg-card p-4">
      <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
      <span>
        Tedarikçim para tutmaz ve ödemeye aracılık etmez. Kapora alıcıdan doğrudan firmanın banka
        hesabına gider; burada yalnızca kaydı ve dekontu saklanır.
      </span>
    </p>
  );
}

export function KaporaBolumu({
  anlasma,
  notGoster,
}: {
  anlasma: AnlasmaAyrintisi;
  /** Kapora formu açıksa not formun üstündedir. */
  notGoster: boolean;
}) {
  return (
    <Bolum baslik="Kapora">
      {notGoster && <ParaNotu />}
      <dl className="grid grid-cols-2 gap-4">
        <Bilgi ad="Tutar">{paraYaz(anlasma.kapora_tutari_kurus)}</Bilgi>
        <Bilgi ad="Oran">
          %{anlasma.kapora_orani} <span className="text-muted-foreground">(anlaşma anında sabitlendi)</span>
        </Bilgi>
      </dl>
      {anlasma.kaporalar.length === 0 ? (
        <p className="text-muted-foreground">Alıcı henüz kapora bildirmedi.</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {anlasma.kaporalar.map((kayit) => (
            <li
              key={kayit.id}
              className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 flex-col gap-2">
                <p>
                  <span className="tabular-nums">{paraYaz(kayit.tutar_kurus)}</span>,{" "}
                  {tarihYaz(kayit.gonderim_tarihi)} tarihinde gönderildi
                </p>
                <KaporaSonucuRozeti sonuc={kaporaSonucu(kayit)} />
              </div>
              {kayit.dekont_yolu ? (
                <Button asChild variant="outline">
                  {/* Yönlendirme yanıtı verdiği için Link değil, düz bağlantı. */}
                  <a
                    href={`/anlasmalar/${anlasma.id}/dekont/${kayit.id}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Dekontu aç<span className="sr-only"> (yeni sekmede)</span>
                  </a>
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground">Dekont eklenmedi</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Bolum>
  );
}
