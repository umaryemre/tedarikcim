import Link from "next/link";
import { SearchX } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Button } from "@/components/ui/button";

export default function FirmaBulunamadi() {
  return (
    <BosDurum
      baslikEtiketi="h1"
      simge={SearchX}
      baslik="Firma bulunamadı"
      aciklama="Bağlantı hatalı olabilir ya da firma hesabını kapatmış olabilir."
      eylem={
        <Button asChild>
          <Link href="/akis">Akışa git</Link>
        </Button>
      }
    />
  );
}
