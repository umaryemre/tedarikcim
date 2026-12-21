import { Package } from "lucide-react";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { IZGARA, ListeKarti } from "@/components/ortak/liste-karti";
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
    <ListeKarti
      gorsel={gorsel}
      simge={Package}
      baslik={ad}
      yol={`/stok/${id}`}
      rozetler={
        <>
          <StokRozeti stokAdedi={stok_adedi} />
          {!aktif && <KatalogDisiRozeti />}
        </>
      }
    >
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
    </ListeKarti>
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
