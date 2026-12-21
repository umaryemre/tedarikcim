import Image from "next/image";
import Link from "next/link";
import { Package } from "lucide-react";
import { IZGARA } from "@/components/gonderi/gonderi-karti";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { Card, CardContent } from "@/components/ui/card";
import { paraYaz, sayiYaz } from "@/lib/bicim";
import { kademeAraliklari } from "@/lib/stok/kurallar";
import type { KartUrunu } from "@/lib/stok/sorgular";
import { KatalogDisiRozeti, StokRozeti } from "./rozetler";

/** Katalogdaki ürün; düzeni ilan kartıyla aynıdır. */
export function UrunKarti({ urun }: { urun: KartUrunu }) {
  const { id, ad, birim, stok_adedi, aktif, kategori, firma, gorsel, kademeler } = urun;
  const araliklar = kademeAraliklari(kademeler);
  const ilk = araliklar.at(0);
  const son = araliklar.at(-1);
  return (
    <Card className="relative h-full py-4 shadow-none has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring">
      <CardContent className="flex gap-4 px-4">
        <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted sm:size-32">
          {gorsel ? (
            <Image
              src={gorsel}
              alt=""
              fill
              sizes="(min-width: 640px) 128px, 80px"
              className="object-cover"
            />
          ) : (
            <Package aria-hidden className="size-8 text-muted-foreground" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <StokRozeti stokAdedi={stok_adedi} />
            {!aktif && <KatalogDisiRozeti />}
          </div>
          <h2 className="text-lg font-semibold wrap-anywhere">
            <Link href={`/stok/${id}`} className="outline-none after:absolute after:inset-0 hover:underline">
              {ad}
            </Link>
          </h2>
          {ilk && son ? (
            <p>
              <span className="font-semibold tabular-nums">{paraYaz(ilk.birimFiyatKurus)}</span> /{" "}
              {birim}
              {son.birimFiyatKurus < ilk.birimFiyatKurus && (
                <span className="block text-sm text-muted-foreground">
                  {sayiYaz(son.enAz)} {birim} ve üzeri {paraYaz(son.birimFiyatKurus)}
                </span>
              )}
            </p>
          ) : (
            <p className="text-muted-foreground">Fiyat girilmemiş</p>
          )}
          <p className="wrap-anywhere">
            {ilk && `En az ${sayiYaz(ilk.enAz)} ${birim} · `}
            {kategori?.ad ?? "Kategorisiz"}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
            <span className="wrap-anywhere">{firma?.ad ?? "Firma bilgisi eklenmemiş"}</span>
            {firma?.dogrulandi && <DogrulanmisRozeti />}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function UrunListesi({ urunler }: { urunler: readonly KartUrunu[] }) {
  return (
    <ul className={IZGARA}>
      {urunler.map((urun) => (
        <li key={urun.id} className="min-w-0">
          <UrunKarti urun={urun} />
        </li>
      ))}
    </ul>
  );
}
