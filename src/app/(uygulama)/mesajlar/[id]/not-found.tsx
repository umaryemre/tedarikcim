import Link from "next/link";
import { SearchX } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Button } from "@/components/ui/button";

/** Taraf olmayan kullanıcı da bu ekranı görür; sohbetin varlığı belli edilmez. */
export default function SohbetBulunamadi() {
  return (
    <BosDurum
      baslikEtiketi="h1"
      simge={SearchX}
      baslik="Sohbet bulunamadı"
      aciklama="Yazışmayı yalnızca teklifin iki tarafı görebilir."
      eylem={
        <Button asChild>
          <Link href="/mesajlar">Mesajlarıma git</Link>
        </Button>
      }
    />
  );
}
