import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cn } from "cn";
import { ImageOff, Info } from "lucide-react";
import { TalepOnerileri } from "@/components/ai/talep-onerileri";
import { DurumDugmesi } from "@/components/gonderi/durum-dugmesi";
import { GonderiDurumuRozeti, GonderiTuruRozeti } from "@/components/gonderi/rozetler";
import { Bilgi } from "@/components/ortak/bilgi";
import { Bolum } from "@/components/ortak/bolum";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { FirmaBaglantisi } from "@/components/ortak/firma-baglantisi";
import { SonucIletisi } from "@/components/ortak/sonuc-iletisi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { SikayetBolumu } from "@/components/sikayet/sikayet-bolumu";
import { TeklifBolumu } from "@/components/teklif/teklif-bolumu";
import { Button } from "@/components/ui/button";
import { sayiYaz, tarihYaz } from "@/lib/bicim";
import { GORUNURLUK_ETIKETI } from "@/lib/etiketler";
import { gonderiOku, type GonderiAyrintisi } from "@/lib/gonderi/sorgular";
import { anlasmaTamam } from "@/lib/teklif/kurallar";
import { anlasilanKapsamlariOku } from "@/lib/teklif/sorgular";
import { oturumOku, rolVarMi } from "@/lib/yetki/oturum";

type Ozellikler = PageProps<"/gonderi/[id]">;

export async function generateMetadata({ params }: Ozellikler): Promise<Metadata> {
  const gonderi = await gonderiOku((await params).id);
  if (!gonderi) return { title: "İlan bulunamadı" };
  const aciklama = gonderi.aciklama?.replace(/\s+/g, " ").trim();
  return {
    title: gonderi.baslik,
    description: aciklama ? aciklama.slice(0, 155) : `${gonderi.baslik}: Tedarikçim'de ilan ayrıntısı.`,
  };
}

export default function GonderiSayfasi({ params, searchParams }: Ozellikler) {
  return (
    <Suspense fallback={<Yukleniyor satir={4} etiket="İlan yükleniyor…" />}>
      <Icerik params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const SONUC_ILETISI: Record<string, string> = {
  acildi: "İlanınız yayınlandı.",
  istendi: "Talebiniz yayınlandı ve firmadan teklif istendi. Firma teklif verince bildirim alırsınız.",
  guncellendi: "Değişiklikler kaydedildi.",
};

async function Icerik({ params, searchParams }: Pick<Ozellikler, "params" | "searchParams">) {
  const [{ id }, { sonuc }, oturum] = await Promise.all([params, searchParams, oturumOku()]);
  const gonderi = await gonderiOku(id);
  if (!gonderi) notFound();

  const sahibi = oturum?.kullaniciId === gonderi.sahip_id;
  const yonetici = oturum !== null && rolVarMi(oturum, "yonetici");
  const anlasildi =
    sahibi &&
    gonderi.durum === "kapandi" &&
    anlasmaTamam(await anlasilanKapsamlariOku(id), gonderi.parcalar);
  const ileti = sahibi && typeof sonuc === "string" ? SONUC_ILETISI[sonuc] : undefined;

  // Sahibi gelen teklifleri bilgilerin yanında, firma teklif düğmesini ilanı okuduktan sonra görür.
  const teklifler = <TeklifBolumu gonderi={gonderi} oturum={oturum} />;

  return (
    <article className="flex flex-col gap-6">
      {ileti && <SonucIletisi>{ileti}</SonucIletisi>}
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <GonderiTuruRozeti tur={gonderi.tur} />
          <GonderiDurumuRozeti durum={gonderi.durum} />
        </div>
        <h1 className="text-3xl font-bold text-balance wrap-anywhere">{gonderi.baslik}</h1>
        <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <span className="wrap-anywhere">
            {gonderi.firma ? (
              <>
                <FirmaBaglantisi firma={gonderi.firma} />, {gonderi.firma.sehir}
              </>
            ) : (
              "Firma bilgisi eklenmemiş"
            )}
          </span>
          {gonderi.firma?.dogrulandi && <DogrulanmisRozeti />}
        </div>
      </header>

      <KapaliUyarisi gonderi={gonderi} sahibi={sahibi} anlasildi={anlasildi} />

      {/* Telefonda sıra: fotoğraf, bilgiler, açıklama, teklif. Geniş ekranda bilgiler ve teklif sağdadır. */}
      <div className="grid gap-6 lg:grid-cols-3 lg:grid-rows-[auto_1fr] lg:items-start">
        {gonderi.gorseller.length > 0 && (
          <div className="min-w-0 lg:col-span-2">
            <Gorseller gonderi={gonderi} />
          </div>
        )}

        <div className="flex min-w-0 flex-col gap-6 lg:col-start-3 lg:row-span-2 lg:row-start-1">
          <Bolum baslik="İlan bilgileri">
            <dl className="grid grid-cols-2 gap-4">
              <div className="col-span-2 border-b pb-4">
                <dt className="text-sm text-muted-foreground">Adet</dt>
                <dd className="text-3xl font-bold tabular-nums">{sayiYaz(gonderi.adet)}</dd>
              </div>
              <Bilgi ad="Kategori">{gonderi.kategori?.ad ?? "Kategorisiz"}</Bilgi>
              <Bilgi ad="Şehir">{gonderi.sehir}</Bilgi>
              <Bilgi ad="Hedef teslim tarihi">
                {gonderi.son_tarih ? tarihYaz(gonderi.son_tarih) : "Belirtilmemiş"}
              </Bilgi>
              <Bilgi ad="Yayın tarihi">{tarihYaz(gonderi.olusturulma)}</Bilgi>
              <Bilgi ad="Görünürlük">{GORUNURLUK_ETIKETI[gonderi.gorunurluk]}</Bilgi>
            </dl>
          </Bolum>

          {sahibi && teklifler}

          {yonetici && (
            <Button asChild variant="outline" className="w-full">
              <Link href={`/yonetim/ilanlar/${gonderi.id}`}>İlanı denetle</Link>
            </Button>
          )}

          {sahibi && gonderi.durum !== "kaldirildi" && (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <Button asChild variant="outline">
                <Link href={`/gonderi/${gonderi.id}/duzenle`}>Düzenle</Link>
              </Button>
              {!anlasildi && (
                <DurumDugmesi gonderiId={gonderi.id} yayinda={gonderi.durum === "yayinda"} />
              )}
            </div>
          )}
        </div>

        <div
          className={cn(
            "flex min-w-0 flex-col gap-6 lg:col-span-2 lg:col-start-1",
            gonderi.gorseller.length > 0 ? "lg:row-start-2" : "lg:row-start-1",
          )}
        >
          <Bolum baslik="Açıklama">
            <p className="whitespace-pre-line wrap-anywhere">
              {gonderi.aciklama || "Açıklama yazılmamış."}
            </p>
          </Bolum>

          {gonderi.parcalar.length > 0 && (
            <Bolum baslik="Parça listesi">
              <ol className="flex flex-col divide-y">
                {gonderi.parcalar.map((parca) => (
                  <li key={parca.id} className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0">
                    <div className="flex justify-between gap-4">
                      <h3 className="min-w-0 font-semibold wrap-anywhere">{parca.ad}</h3>
                      <p className="shrink-0 font-semibold tabular-nums">{sayiYaz(parca.adet)} adet</p>
                    </div>
                    {parca.aciklama && (
                      <p className="whitespace-pre-line text-muted-foreground wrap-anywhere">
                        {parca.aciklama}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </Bolum>
          )}

          {sahibi && gonderi.durum === "yayinda" && gonderi.tur !== "stok_ilani" && (
            <Suspense fallback={<Yukleniyor satir={3} etiket="Firma önerileri yükleniyor…" />}>
              <TalepOnerileri gonderi={gonderi} />
            </Suspense>
          )}

          {!sahibi && teklifler}

          {oturum && !sahibi && !yonetici && !oturum.aski && gonderi.durum === "yayinda" && (
            <SikayetBolumu gonderiId={gonderi.id} kullaniciId={oturum.kullaniciId} />
          )}
        </div>
      </div>
    </article>
  );
}

/** Kapalı ilanı yalnızca sahibi, teklif vermiş firma ve yönetici açabilir (RLS). */
function KapaliUyarisi({
  gonderi: { durum, kaldirma_gerekcesi },
  sahibi,
  anlasildi,
}: {
  gonderi: Pick<GonderiAyrintisi, "durum" | "kaldirma_gerekcesi">;
  sahibi: boolean;
  anlasildi: boolean;
}) {
  if (durum === "yayinda") return null;
  const sahibine = anlasildi
    ? " Anlaşma yapıldığı için yeniden açılamaz."
    : " Dilediğinizde yeniden açabilirsiniz.";
  return (
    <p className="flex gap-2 rounded-lg border border-warning bg-warning-zemin p-4">
      <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-warning" />
      <span>
        <strong className="font-semibold">
          {durum === "kapandi" ? "Bu ilan kapalı." : "Bu ilan yönetici tarafından kaldırıldı."}
        </strong>{" "}
        {durum === "kapandi"
          ? `Akışta görünmez ve yeni teklif almaz.${sahibi ? sahibine : ""}`
          : "Akışta görünmez; düzenlenemez ve yeniden açılamaz."}
        {kaldirma_gerekcesi && (
          <span className="mt-1 block whitespace-pre-line wrap-anywhere">
            <strong className="font-semibold">Gerekçe:</strong> {kaldirma_gerekcesi}
          </span>
        )}
      </span>
    </p>
  );
}

function Gorseller({ gonderi }: { gonderi: GonderiAyrintisi }) {
  return (
    <ul aria-label="Görseller" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {gonderi.gorseller.map(({ id, adres }, sira) => (
        <li
          key={id}
          className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-secondary first:col-span-full first:aspect-3/2 first:rounded-xl"
        >
          {adres ? (
            <Image
              src={adres}
              alt={`${gonderi.baslik}, görsel ${sira + 1}`}
              fill
              preload={sira === 0}
              sizes={sira === 0 ? "(min-width: 1152px) 728px, (min-width: 1024px) 66vw, 100vw" : "(min-width: 640px) 25vw, 50vw"}
              className="object-cover"
            />
          ) : (
            <ImageOff aria-label={`Görsel ${sira + 1} yüklenemedi`} className="size-8 text-muted-foreground" />
          )}
        </li>
      ))}
    </ul>
  );
}
