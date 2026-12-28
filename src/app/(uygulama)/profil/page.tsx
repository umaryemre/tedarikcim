import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bolum } from "@/components/ortak/bolum";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { FirmaForm, KisiselForm, RolForm } from "@/components/profil/formlar";
import { Button } from "@/components/ui/button";
import { sonBasvuruOku } from "@/lib/dogrulama/sorgular";
import { firmaOku } from "@/lib/profil/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Profil" };

export default function ProfilSayfasi() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <SayfaBasligi baslik="Profil" />
      <Suspense fallback={<Yukleniyor satir={6} />}>
        <Icerik />
      </Suspense>
    </div>
  );
}

async function Icerik() {
  const oturum = await oturumIste("/profil");
  const [firma, basvuru] = await Promise.all([
    firmaOku(oturum.kullaniciId),
    sonBasvuruOku(oturum.kullaniciId),
  ]);
  const uretici = rolVarMi(oturum, "uretici");

  return (
    <>
      <Bolum baslik="Kişisel bilgiler">
        <p className="break-words text-muted-foreground">E-posta: {oturum.eposta}</p>
        <KisiselForm adSoyad={oturum.adSoyad} telefon={oturum.telefon} />
      </Bolum>
      <Bolum baslik="Hesap türü">
        <RolForm roller={oturum.roller} />
      </Bolum>
      <Bolum baslik="Firma bilgileri" ek={firma?.dogrulandi && <DogrulanmisRozeti />}>
        {!firma && (
          <p className="text-muted-foreground">
            Henüz firma eklemediniz. Firma adı ve şehir yeterlidir, kalanını sonra
            tamamlayabilirsiniz.
          </p>
        )}
        {firma && (
          <Button asChild variant="outline" className="w-full sm:w-fit">
            <Link href={`/firma/${firma.id}`}>Firma sayfanızı ve puanlarınızı görün</Link>
          </Button>
        )}
        <FirmaForm
          key={String(uretici)}
          firma={firma}
          uretici={uretici}
          adKilitli={Boolean(firma?.dogrulandi) || basvuru?.durum === "beklemede"}
        />
      </Bolum>
    </>
  );
}
