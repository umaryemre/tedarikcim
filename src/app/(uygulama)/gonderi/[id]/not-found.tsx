import Link from "next/link";
import { SearchX } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Button } from "@/components/ui/button";

/** Yetkisiz kullanıcı da bu ekranı görür; ilanın var olduğu belli edilmez. */
export default function IlanBulunamadi() {
  return (
    <BosDurum
      baslikEtiketi="h1"
      simge={SearchX}
      baslik="İlan bulunamadı"
      aciklama="İlan kapanmış, kaldırılmış ya da yalnızca doğrulanmış firmalara açık olabilir."
      eylem={
        <Button asChild>
          <Link href="/akis">Akışa dön</Link>
        </Button>
      }
    />
  );
}
