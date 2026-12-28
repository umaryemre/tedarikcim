import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Lock } from "lucide-react";
import { GonderiFormu } from "@/components/gonderi/gonderi-formu";
import { BosDurum } from "@/components/ortak/bos-durum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { Button } from "@/components/ui/button";
import { aiDurumuOku } from "@/lib/ai/kullanim";
import { gunYaz } from "@/lib/bicim";
import { acilabilirTurler } from "@/lib/gonderi/kurallar";
import { kategorileriOku } from "@/lib/gonderi/sorgular";
import { firmaOku } from "@/lib/profil/sorgular";
import { oturumIste } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "İlan aç" };

export default function YeniGonderiSayfasi() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <SayfaBasligi baslik="İlan aç">
        Yayınlanan ilan akışta görünür. Dilediğinizde düzenleyebilir ya da kapatabilirsiniz.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} />}>
        <Icerik />
      </Suspense>
    </div>
  );
}

async function Icerik() {
  const oturum = await oturumIste("/gonderi/yeni");
  const turler = acilabilirTurler(oturum.roller);
  if (turler.length === 0) {
    return (
      <BosDurum
        simge={Lock}
        baslik="Hesap türünüz ilan açamaz"
        aciklama="Talebi alıcı, stok ilanını toptancı açar. Bu işleri de yapıyorsanız profilinizden hesap türünüze ekleyin."
        eylem={
          <Button asChild>
            <Link href="/profil">Profile git</Link>
          </Button>
        }
      />
    );
  }

  const [kategoriler, firma, ai] = await Promise.all([
    kategorileriOku(),
    firmaOku(oturum.kullaniciId),
    aiDurumuOku(oturum),
  ]);
  return (
    <>
      {!firma && (
        <p className="rounded-lg border bg-muted p-4">
          İlanınızda firma adınız görünmeyecek.{" "}
          <Link
            href="/profil"
            className="rounded-md font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Profilinizden firma ekleyebilirsiniz.
          </Link>
        </p>
      )}
      <GonderiFormu
        kategoriler={kategoriler}
        bugun={gunYaz(new Date())}
        turler={turler}
        sehir={firma?.sehir}
        ai={ai}
      />
    </>
  );
}
