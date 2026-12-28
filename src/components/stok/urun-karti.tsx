import { Package } from "lucide-react";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { IZGARA, KartAltligi, ListeKarti } from "@/components/ortak/liste-karti";
import { paraYaz, sayiYaz } from "@/lib/bicim";
import { kademeAraliklari } from "@/lib/stok/kurallar";
import type { KartUrunu } from "@/lib/stok/sorgular";
import { KatalogDisiRozeti, StokRozeti } from "./rozetler";

/** Katalogdaki ürün; düzeni ilan kartıyla aynıdır. */
export function UrunKarti({
  urun,
  oncelikli,
  baslikEtiketi,
}: {
  urun: KartUrunu;
  oncelikli?: boolean;
  baslikEtiketi?: "h2" | "h3";
}) {
  const { id, ad, birim, stok_adedi, aktif, kategori, firma, gorsel, kademeler } = urun;
  const araliklar = kademeAraliklari(kademeler);
  const ilk = araliklar.at(0);
  const son = araliklar.at(-1);
  return (
    <ListeKarti
      gorsel={gorsel}
      simge={Package}
      ust={kategori?.ad ?? "Kategorisiz"}
      baslik={ad}
      yol={`/stok/${id}`}
      oncelikli={oncelikli}
      baslikEtiketi={baslikEtiketi}
      rozetler={
        <>
          <StokRozeti stokAdedi={stok_adedi} />
          {!aktif && <KatalogDisiRozeti />}
        </>
      }
    >
      {ilk && son ? (
        <div className="flex flex-col gap-1">
          <p>
            <span className="text-xl font-bold tabular-nums">{paraYaz(ilk.birimFiyatKurus)}</span> /{" "}
            {birim}
          </p>
          <p className="text-sm text-muted-foreground">
            {son.birimFiyatKurus < ilk.birimFiyatKurus && (
              <span className="block">
                {sayiYaz(son.enAz)} {birim} ve üzeri {paraYaz(son.birimFiyatKurus)}
              </span>
            )}
            En az {sayiYaz(ilk.enAz)} {birim}
          </p>
        </div>
      ) : (
        <p className="text-muted-foreground">Fiyat girilmemiş</p>
      )}
      <KartAltligi firma={firma?.ad}>{firma?.dogrulandi && <DogrulanmisRozeti />}</KartAltligi>
    </ListeKarti>
  );
}

export function UrunListesi({
  urunler,
  baslikEtiketi,
}: {
  urunler: readonly KartUrunu[];
  /** Liste sayfanın bir bölümüyse "h3"; ilk kart da öncelikli yüklenmez. */
  baslikEtiketi?: "h3";
}) {
  return (
    <ul className={IZGARA}>
      {urunler.map((urun, sira) => (
        <li key={urun.id} className="min-w-0">
          <UrunKarti urun={urun} oncelikli={sira === 0 && !baslikEtiketi} baslikEtiketi={baslikEtiketi} />
        </li>
      ))}
    </ul>
  );
}
