import Link from "next/link";
import { SearchX } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Button } from "@/components/ui/button";

/** Taraf olmayan kullanıcı da bu ekranı görür; anlaşmanın varlığı belli edilmez. */
export default function AnlasmaBulunamadi() {
  return (
    <BosDurum
      baslikEtiketi="h1"
      simge={SearchX}
      baslik="Anlaşma bulunamadı"
      aciklama="Anlaşmayı yalnızca alıcısı ve teklifi veren firma görebilir."
      eylem={
        <Button asChild>
          <Link href="/anlasmalar">Anlaşmalarıma git</Link>
        </Button>
      }
    />
  );
}
