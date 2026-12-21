import Link from "next/link";
import { SearchX } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Button } from "@/components/ui/button";

export default function UrunBulunamadi() {
  return (
    <BosDurum
      baslikEtiketi="h1"
      simge={SearchX}
      baslik="Ürün bulunamadı"
      aciklama="Ürün katalogdan kaldırılmış olabilir."
      eylem={
        <Button asChild>
          <Link href="/stok">Kataloğa dön</Link>
        </Button>
      }
    />
  );
}
