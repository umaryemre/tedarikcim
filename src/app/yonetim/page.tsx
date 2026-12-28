import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FileCheck, Flag, TriangleAlert } from "lucide-react";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { YalnizcaYonetici } from "@/components/ortak/yalnizca-yonetici";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { sayiYaz } from "@/lib/bicim";
import { ozetOku } from "@/lib/yonetim/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Yönetim" };

export default function YonetimSayfasi() {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="Yönetim">Kararınızı bekleyen işler.</SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={3} etiket="Özet yükleniyor…" />}>
        <Icerik />
      </Suspense>
    </div>
  );
}

async function Icerik() {
  const oturum = await oturumIste("/yonetim");
  if (!rolVarMi(oturum, "yonetici")) return <YalnizcaYonetici />;
  const ozet = await ozetOku();
  const isler = [
    {
      ad: "Bekleyen doğrulama başvurusu",
      sayi: ozet.bekleyen_basvuru,
      yol: "/yonetim/dogrulamalar",
      simge: FileCheck,
    },
    {
      ad: "Karar bekleyen itiraz",
      sayi: ozet.acik_itiraz,
      yol: "/yonetim/itirazlar",
      simge: TriangleAlert,
    },
    { ad: "Yeni ilan şikâyeti", sayi: ozet.yeni_sikayet, yol: "/yonetim/ilanlar", simge: Flag },
  ];
  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {isler.map(({ ad, sayi, yol, simge: Simge }) => (
        <li key={yol}>
          <Link
            href={yol}
            className="flex h-full flex-col gap-2 rounded-lg border bg-card p-4 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex items-center gap-2 text-3xl font-bold tabular-nums">
              <Simge aria-hidden className={sayi > 0 ? "size-6 text-warning" : "size-6 text-muted-foreground"} />
              {sayiYaz(sayi)}
            </span>
            <span>{ad}</span>
            <span className="text-sm text-muted-foreground">
              {sayi > 0 ? "Listeyi aç" : "Bekleyen iş yok"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
