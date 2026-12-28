import Image from "next/image";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Factory, ShieldCheck, ShoppingCart, Warehouse } from "lucide-react";
import { GonderiListesi, GonderiListesiIskeleti } from "@/components/gonderi/gonderi-karti";
import { Button } from "@/components/ui/button";
import aliciFotografi from "@/gorseller/alici.jpg";
import atolyeFotografi from "@/gorseller/atolye.jpg";
import metalFotografi from "@/gorseller/metal.jpg";
import paletFotografi from "@/gorseller/palet.jpg";
import toptanciFotografi from "@/gorseller/toptanci.jpg";
import ureticiFotografi from "@/gorseller/uretici.jpg";
import { hatayiYaz } from "@/lib/form/sonuc";
import { akisOku } from "@/lib/gonderi/sorgular";

const roller = [
  {
    ad: "Alıcı",
    simge: ShoppingCart,
    fotograf: aliciFotografi,
    aciklama:
      "Üretim ya da toptan alım talebi açar, gelen teklifleri yan yana karşılaştırır ve birini kabul eder.",
  },
  {
    ad: "Üretici",
    simge: Factory,
    fotograf: ureticiFotografi,
    aciklama:
      "Üretim taleplerine fiyat, en az adet ve teslim süresiyle teklif verir, siparişi adım adım yürütür.",
  },
  {
    ad: "Toptancı",
    simge: Warehouse,
    fotograf: toptanciFotografi,
    aciklama:
      "Stok kataloğunu tutar ve toptan alım taleplerine elindeki ürünlerle teklif verir.",
  },
];

const adimlar = [
  { baslik: "Talep açın", aciklama: "Ne, kaç adet, ne zamana lazım: ihtiyacınızı yazın." },
  { baslik: "Teklifleri karşılaştırın", aciklama: "Doğrulanmış üretici ve toptancıların fiyat, en az adet ve teslim sürelerini yan yana görün." },
  { baslik: "Siparişi izleyin", aciklama: "Kabul ettiğiniz teklif anlaşmaya dönüşür; kapora, numune, üretim ve teslim adım adım izlenir." },
];

export default function AnaSayfa() {
  return (
    <div className="-mt-8 flex flex-col gap-16 pb-8 sm:-mt-10 sm:gap-20">
      <section className="koyu-zemin tam-en grid gap-10 py-12 lg:grid-cols-2 lg:items-center lg:gap-12 lg:py-16">
        <div className="flex flex-col gap-6">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            Aradığınız ürünü üretene ya da toptan satana tek talepte ulaşın
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Tedarikçim, alıcıyı Türkiye’deki üretici ve toptancılarla buluşturan bir B2B platformudur.
            Talebinizi yazarsınız, firmalar teklif verir, siz en uygununu seçersiniz.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild className="w-full sm:w-fit">
              <Link href="/kayit">Ücretsiz hesap açın</Link>
            </Button>
            <Button asChild variant="outline" className="w-full sm:w-fit">
              <Link href="/akis">Açık taleplere göz atın</Link>
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-3 grid-rows-2 gap-3">
          <Image
            src={atolyeFotografi}
            alt=""
            preload
            sizes="(min-width: 1152px) 350px, (min-width: 1024px) 33vw, 66vw"
            className="col-span-2 row-span-2 size-full rounded-xl object-cover"
          />
          <Image
            src={metalFotografi}
            alt=""
            sizes="(min-width: 1152px) 170px, 33vw"
            className="aspect-square size-full rounded-xl object-cover"
          />
          <Image
            src={paletFotografi}
            alt=""
            sizes="(min-width: 1152px) 170px, 33vw"
            className="aspect-square size-full rounded-xl object-cover"
          />
        </div>
      </section>

      <Suspense fallback={<GonderiListesiIskeleti kart={3} />}>
        <YeniIlanlar />
      </Suspense>

      <section aria-labelledby="isleyis" className="flex flex-col gap-6">
        <h2 id="isleyis" className="text-2xl font-bold tracking-tight">
          Üç adımda nasıl çalışır?
        </h2>
        <ol className="grid gap-8 md:grid-cols-3">
          {adimlar.map(({ baslik, aciklama }, sira) => (
            <li key={baslik} className="flex flex-col gap-3 border-t-4 border-vurgu pt-4">
              <span aria-hidden className="text-4xl font-bold text-primary tabular-nums">
                {sira + 1}
              </span>
              <h3 className="text-lg font-semibold">{baslik}</h3>
              <p className="text-muted-foreground">{aciklama}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="roller" className="flex flex-col gap-6">
        <h2 id="roller" className="text-2xl font-bold tracking-tight">
          Kimler için?
        </h2>
        <ul className="grid gap-4 sm:gap-6 md:grid-cols-3">
          {roller.map(({ ad, simge: Simge, fotograf, aciklama }) => (
            <li key={ad} className="flex flex-col overflow-hidden rounded-xl border bg-card">
              <Image
                src={fotograf}
                alt=""
                sizes="(min-width: 1152px) 352px, (min-width: 768px) 33vw, 100vw"
                className="aspect-3/2 w-full object-cover"
              />
              <div className="flex flex-col gap-2 p-5">
                <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <Simge aria-hidden className="size-5 text-primary" />
                  {ad}
                </h3>
                <p className="text-muted-foreground">{aciklama}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex gap-4 rounded-xl bg-primary-zemin p-6">
        <ShieldCheck aria-hidden className="size-8 shrink-0 text-primary" />
        <p className="max-w-3xl">
          <strong className="font-semibold">Platform para tutmaz.</strong> Kapora doğrudan satıcıya
          gönderilir; burada yalnızca kaydı ve dekontu saklanır. Firmalar vergi levhasıyla
          doğrulanır, anlaşmazlıkta itiraz açabilirsiniz.
        </p>
      </div>
    </div>
  );
}

/** Akışın en yeni üç ilanı. Okunamazsa tanıtım sayfası bu bölüm olmadan açılır. */
async function YeniIlanlar() {
  let gonderiler: Awaited<ReturnType<typeof akisOku>>["gonderiler"];
  try {
    ({ gonderiler } = await akisOku({ imlec: null }));
  } catch (hata) {
    unstable_rethrow(hata);
    hatayiYaz("ana-sayfa-ilanlar", hata);
    return null;
  }
  if (gonderiler.length === 0) return null;
  return (
    <section aria-labelledby="yeni-ilanlar" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="yeni-ilanlar" className="text-2xl font-bold tracking-tight">
          Yeni ilanlar
        </h2>
        <Button asChild variant="link" className="px-0">
          <Link href="/akis">
            Bütün ilanlar
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
      <GonderiListesi gonderiler={gonderiler.slice(0, 3)} baslikEtiketi="h3" />
    </section>
  );
}
