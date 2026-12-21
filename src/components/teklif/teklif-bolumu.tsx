import Link from "next/link";
import { Bolum } from "@/components/ortak/bolum";
import { Button } from "@/components/ui/button";
import { gunYaz, paraYaz, sayiYaz, tarihYaz } from "@/lib/bicim";
import type { GonderiAyrintisi } from "@/lib/gonderi/sorgular";
import {
  gecerliDurum,
  kapsamAcik,
  kapsamlar,
  teklifAlirMi,
  teklifEngeli,
} from "@/lib/teklif/kurallar";
import {
  anlasilanKapsamlariOku,
  bekleyenTekliflerim,
  bekleyenTeklifSayisi,
} from "@/lib/teklif/sorgular";
import type { Oturum } from "@/lib/yetki/oturum";
import { TeklifDurumuRozeti } from "./rozetler";

/** İlan ayrıntısındaki teklif bölümü: sahibine karşılaştırma, uygun firmaya teklif verme. */
export async function TeklifBolumu({
  gonderi,
  oturum,
}: {
  gonderi: GonderiAyrintisi;
  oturum: Oturum | null;
}) {
  if (!teklifAlirMi(gonderi.tur)) return null;
  const engel = teklifEngeli(gonderi, oturum);

  if (oturum?.kullaniciId === gonderi.sahip_id) {
    const sayi = await bekleyenTeklifSayisi(gonderi.id);
    return (
      <Bolum baslik="Gelen teklifler">
        <p>
          {sayi > 0
            ? `${sayiYaz(sayi)} teklif kararınızı bekliyor.`
            : "Kararınızı bekleyen teklif yok."}
        </p>
        <Button asChild className="w-full sm:w-fit">
          <Link href={`/gonderi/${gonderi.id}/teklifler`}>Teklifleri karşılaştır</Link>
        </Button>
      </Bolum>
    );
  }
  if (engel === "kapali") return null;
  if (!oturum) {
    return (
      <Bolum baslik="Teklif verin">
        <p>Bu talebe teklif vermek için hesabınıza girin.</p>
        <Button asChild className="w-full sm:w-fit">
          <Link href={`/giris?donus=${encodeURIComponent(`/gonderi/${gonderi.id}`)}`}>Giriş yap</Link>
        </Button>
      </Bolum>
    );
  }
  if (engel) {
    return (
      <p className="text-muted-foreground">
        {gonderi.tur === "uretim_talebi"
          ? "Üretim taleplerine üretici hesapları teklif verir."
          : "Toptan alım taleplerine toptancı hesapları teklif verir."}
      </p>
    );
  }

  const [tekliflerim, anlasilan] = await Promise.all([
    bekleyenTekliflerim(gonderi.id, oturum.kullaniciId),
    anlasilanKapsamlariOku(gonderi.id),
  ]);
  const secenekler = kapsamlar(gonderi);
  const acikVar = secenekler.some(
    ({ parcaId }) =>
      kapsamAcik(anlasilan, parcaId) && !tekliflerim.some(({ parca_id }) => parca_id === parcaId),
  );
  const bugun = gunYaz(new Date());
  return (
    <Bolum baslik={tekliflerim.length > 0 ? "Teklifiniz" : "Teklif verin"}>
      {tekliflerim.length > 0 ? (
        <ul className="flex flex-col divide-y">
          {tekliflerim.map((teklif) => (
            <li
              key={teklif.id}
              className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <p className="font-semibold wrap-anywhere">
                  {secenekler.find(({ parcaId }) => parcaId === teklif.parca_id)?.ad}
                </p>
                <p>
                  Birim fiyat <span className="tabular-nums">{paraYaz(teklif.birim_fiyat_kurus)}</span>,
                  son geçerlilik {tarihYaz(teklif.gecerlilik_tarihi)}
                </p>
                <TeklifDurumuRozeti durum={gecerliDurum(teklif, bugun)} />
              </div>
              <Button asChild variant="outline">
                <Link href={`/tekliflerim/${teklif.id}/duzenle`}>Düzenle</Link>
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        acikVar && (
          <p>
            Teklifinizi yalnızca talebin sahibi görür; diğer firmalar göremez.
            {gonderi.parcalar.length > 0 && " Talebin tamamı ya da tek bir parçası için verebilirsiniz."}
          </p>
        )
      )}
      {acikVar ? (
        <Button
          asChild
          variant={tekliflerim.length > 0 ? "outline" : "default"}
          className="w-full sm:w-fit"
        >
          <Link href={`/gonderi/${gonderi.id}/teklifler/yeni`}>
            {tekliflerim.length > 0 ? "Başka bir kapsama teklif ver" : "Teklif ver"}
          </Link>
        </Button>
      ) : (
        tekliflerim.length === 0 && <p>Bu talep için anlaşma yapıldı; yeni teklif alınmıyor.</p>
      )}
    </Bolum>
  );
}
