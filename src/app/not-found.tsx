import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sayfa bulunamadı" };

export default function SayfaBulunamadi() {
  return (
    <BosDurum
      baslikEtiketi="h1"
      simge={SearchX}
      baslik="Sayfa bulunamadı"
      aciklama="Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir."
      eylem={
        <Button asChild>
          <Link href="/">Ana sayfaya dön</Link>
        </Button>
      }
    />
  );
}
