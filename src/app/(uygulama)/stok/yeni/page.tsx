import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Lock } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { UrunFormu } from "@/components/stok/urun-formu";
import { Button } from "@/components/ui/button";
import { kategorileriOku } from "@/lib/gonderi/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Ürün ekle" };

export default function YeniUrunSayfasi() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <SayfaBasligi baslik="Ürün ekle">
        Eklenen ürün katalogda herkese görünür. Dilediğinizde düzenleyebilir ya da
        kaldırabilirsiniz.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} />}>
        <Icerik />
      </Suspense>
    </div>
  );
}

async function Icerik() {
  const oturum = await oturumIste("/stok/yeni");
  if (!rolVarMi(oturum, "toptanci")) {
    return (
      <BosDurum
        simge={Lock}
        baslik="Hesap türünüz kataloğa ürün ekleyemez"
        aciklama="Stok kataloğunu toptancı tutar. Toptan satış da yapıyorsanız profilinizden hesap türünüze ekleyin."
        eylem={
          <Button asChild>
            <Link href="/profil">Profile git</Link>
          </Button>
        }
      />
    );
  }
  return <UrunFormu kategoriler={await kategorileriOku()} />;
}
