import Link from "next/link";
import { SearchX } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Button } from "@/components/ui/button";

export default function ItirazBulunamadi() {
  return (
    <BosDurum
      baslikEtiketi="h1"
      simge={SearchX}
      baslik="İtiraz bulunamadı"
      aciklama="Bağlantı hatalı olabilir. İtirazların tamamı listededir."
      eylem={
        <Button asChild>
          <Link href="/yonetim/itirazlar">İtirazlara git</Link>
        </Button>
      }
    />
  );
}
