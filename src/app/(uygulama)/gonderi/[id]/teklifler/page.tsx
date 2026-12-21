import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Sekme } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { SonucIletisi } from "@/components/ortak/sonuc-iletisi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { KarsilastirmaTablosu } from "@/components/teklif/karsilastirma-tablosu";
import { Button } from "@/components/ui/button";
import { gunYaz, sayiYaz } from "@/lib/bicim";
import {
  kapsamlar,
  siralamaOku,
  SIRALAMALAR,
  teklifAlirMi,
  teklifleriSirala,
  type Siralama,
} from "@/lib/teklif/kurallar";
import { EN_COK_KARSILASTIRMA } from "@/lib/teklif/liste";
import { karsilastirmaOku } from "@/lib/teklif/sorgular";
import { oturumIste } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Teklifleri karşılaştır" };

type Ozellikler = PageProps<"/gonderi/[id]/teklifler">;

const SIRALAMA_ETIKETI: Record<Siralama, string> = {
  toplam: "Toplam maliyet",
  sure: "Teslim süresi",
  fiyat: "Birim fiyat",
};

const SONUC_ILETISI: Record<string, string> = {
  kabul: "Teklif kabul edildi ve anlaşma kaydı oluştu.",
  ret: "Teklif reddedildi.",
};

export default function TekliflerSayfasi({ params, searchParams }: Ozellikler) {
  return (
    <Suspense fallback={<Yukleniyor satir={5} etiket="Teklifler yükleniyor…" />}>
      <Icerik params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Icerik({ params, searchParams }: Ozellikler) {
  const [{ id }, { sirala, sonuc }] = await Promise.all([params, searchParams]);
  const yol = `/gonderi/${id}/teklifler`;
  const oturum = await oturumIste(yol);
  const veri = await karsilastirmaOku(id);
  // Teklifleri RLS süzer; sayfayı yalnızca talebin sahibi açar.
  if (veri?.gonderi.sahip_id !== oturum.kullaniciId || !teklifAlirMi(veri.gonderi.tur)) notFound();

  const { gonderi, anlasilan } = veri;
  const siralama = siralamaOku(sirala);
  const bugun = gunYaz(new Date());
  const ileti = typeof sonuc === "string" ? SONUC_ILETISI[sonuc] : undefined;
  const gruplar = kapsamlar(gonderi)
    .map((kapsam) => ({
      kapsam,
      teklifler: teklifleriSirala(
        gonderi.teklifler.filter(({ parca_id }) => parca_id === kapsam.parcaId),
        kapsam.adet,
        siralama,
        bugun,
      ),
    }))
    .filter(({ teklifler }) => teklifler.length > 0);
  const ilanaDon = (
    <Button asChild variant="outline" className="w-full sm:w-fit">
      <Link href={`/gonderi/${id}`}>İlana dön</Link>
    </Button>
  );

  return (
    <div className="flex flex-col gap-6">
      {ileti && <SonucIletisi>{ileti}</SonucIletisi>}
      <SayfaBasligi baslik="Teklifleri karşılaştır">{gonderi.baslik}</SayfaBasligi>

      {gruplar.length === 0 ? (
        <BosDurum
          baslik="Henüz teklif gelmedi"
          aciklama={
            gonderi.durum === "yayinda"
              ? `Uygun ${gonderi.tur === "uretim_talebi" ? "üreticiler" : "toptancılar"} teklif verdikçe burada fiyat, süre ve toplam maliyetiyle yan yana görünür. Ayrıntılı açıklama ve görsel daha çok teklif getirir.`
              : "İlan kapalı olduğu için yeni teklif almıyor. İlanı yeniden açarsanız firmalar teklif verebilir."
          }
          eylem={ilanaDon}
        />
      ) : (
        <>
          <nav aria-label="Sıralama" className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Sırala:</span>
            {SIRALAMALAR.map((olcut) => (
              <Sekme
                key={olcut}
                ad={SIRALAMA_ETIKETI[olcut]}
                yol={olcut === "toplam" ? yol : `${yol}?sirala=${olcut}`}
                etkin={olcut === siralama}
              />
            ))}
          </nav>
          {gruplar.map(({ kapsam, teklifler }) => (
            <section key={kapsam.parcaId ?? "tamami"} className="flex flex-col gap-4">
              <h2 className="text-lg font-semibold wrap-anywhere">
                {kapsam.parcaId === null ? kapsam.ad : `Parça: ${kapsam.ad}`}{" "}
                <span className="font-normal text-muted-foreground">
                  {sayiYaz(kapsam.adet)} adet, {sayiYaz(teklifler.length)} teklif
                </span>
              </h2>
              <KarsilastirmaTablosu
                kapsam={kapsam}
                teklifler={teklifler}
                hepsi={gonderi.teklifler}
                anlasilan={anlasilan}
                bugun={bugun}
              />
            </section>
          ))}
          <p className="text-sm text-muted-foreground">
            Toplam maliyet: birim fiyat × istenen adet + kalıp maliyeti + numune ücreti. Geri çekilen
            teklifler gösterilmez.
            {gonderi.teklifler.length >= EN_COK_KARSILASTIRMA &&
              ` En fazla ${EN_COK_KARSILASTIRMA} teklif gösterilir; önce karar bekleyenler gelir.`}
          </p>
          {ilanaDon}
        </>
      )}
    </div>
  );
}
