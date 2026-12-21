import Link from "next/link";
import { Lock } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Button } from "@/components/ui/button";

/** Yönetim sayfalarını açan, yönetici olmayan kullanıcının gördüğü ekran. */
export function YalnizcaYonetici() {
  return (
    <BosDurum
      simge={Lock}
      baslik="Bu sayfa yalnızca yöneticiler içindir"
      aciklama="Hesabınızın bu sayfayı görme yetkisi yok."
      eylem={
        <Button asChild>
          <Link href="/profil">Profile git</Link>
        </Button>
      }
    />
  );
}
