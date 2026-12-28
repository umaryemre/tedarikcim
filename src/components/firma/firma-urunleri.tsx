import Link from "next/link";
import { UrunListesi } from "@/components/stok/urun-karti";
import { Button } from "@/components/ui/button";
import { katalogOku } from "@/lib/stok/sorgular";

const GOSTERILEN = 6;

/** Firmanın katalogdaki son ürünleri; ürünü yoksa bölüm çizilmez. */
export async function FirmaUrunleri({ firmaId, sahipId }: { firmaId: string; sahipId: string }) {
  const { urunler } = await katalogOku({ imlec: null, sahipId, boy: GOSTERILEN });
  if (urunler.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">Satıştaki ürünleri</h2>
      <UrunListesi urunler={urunler} baslikEtiketi="h3" />
      <Button asChild variant="outline" className="w-full sm:w-fit">
        <Link href={`/stok?firma=${firmaId}`}>Firmanın bütün ürünleri</Link>
      </Button>
    </section>
  );
}
