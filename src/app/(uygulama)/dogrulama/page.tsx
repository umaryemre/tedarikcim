import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Building2, Lock } from "lucide-react";
import { BasvuruFormu } from "@/components/dogrulama/basvuru-formu";
import { BasvuruDurumuRozeti } from "@/components/ortak/basvuru-durumu-rozeti";
import { Bolum } from "@/components/ortak/bolum";
import { BosDurum } from "@/components/ortak/bos-durum";
import { DogrulanmisRozeti } from "@/components/ortak/dogrulanmis-rozeti";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { Button } from "@/components/ui/button";
import { tarihYaz } from "@/lib/bicim";
import { sonBasvuruOku } from "@/lib/dogrulama/sorgular";
import { firmaOku } from "@/lib/profil/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Firma doğrulama" };

export default function DogrulamaSayfasi() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <SayfaBasligi baslik="Firma doğrulama">
        Vergi levhanızı yönetici inceler. Onaylanınca firmanızın yanında “Doğrulanmış” rozeti
        görünür.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor />}>
        <Icerik />
      </Suspense>
    </div>
  );
}

const profileGit = (
  <Button asChild>
    <Link href="/profil">Profile git</Link>
  </Button>
);

async function Icerik() {
  const oturum = await oturumIste("/dogrulama");
  if (!rolVarMi(oturum, "uretici", "toptanci")) {
    return (
      <BosDurum
        simge={Lock}
        baslik="Bu sayfa üretici ve toptancılar içindir"
        aciklama="Üretim ya da toptan satış yapıyorsanız profilinizden hesap türünüzü değiştirin."
        eylem={profileGit}
      />
    );
  }

  const [firma, basvuru] = await Promise.all([
    firmaOku(oturum.kullaniciId),
    sonBasvuruOku(oturum.kullaniciId),
  ]);
  if (!firma) {
    return (
      <BosDurum
        simge={Building2}
        baslik="Önce firmanızı ekleyin"
        aciklama="Başvuru için profilinizde firma adı ve şehir bilgisi bulunmalı."
        eylem={profileGit}
      />
    );
  }

  return (
    <>
      {basvuru && (
        <Bolum baslik="Son başvurunuz" ek={<BasvuruDurumuRozeti durum={basvuru.durum} />}>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Bilgi ad="Firma">{firma.ad}</Bilgi>
            <Bilgi ad="Başvuru tarihi">{tarihYaz(basvuru.olusturulma)}</Bilgi>
            <Bilgi ad="Vergi numarası">{basvuru.vergi_no}</Bilgi>
            <Bilgi ad="Vergi dairesi">{basvuru.vergi_dairesi}</Bilgi>
          </dl>
          {basvuru.durum === "beklemede" && (
            <p>Sıra yöneticide: başvurunuzun incelenmesi bekleniyor. Şu an yapmanız gereken bir şey yok.</p>
          )}
          {basvuru.durum === "reddedildi" && (
            <div className="flex flex-col gap-1">
              <h3 className="font-semibold">Ret gerekçesi</h3>
              <p className="break-words whitespace-pre-line">{basvuru.ret_gerekcesi}</p>
            </div>
          )}
          <Button asChild variant="outline" className="w-full sm:w-fit">
            <a href={`/dogrulama/levha/${basvuru.id}`} target="_blank" rel="noreferrer">
              Vergi levhasını aç
            </a>
          </Button>
        </Bolum>
      )}
      {firma.dogrulandi ? (
        <div className="flex flex-wrap items-center gap-2">
          <DogrulanmisRozeti />
          <p>{firma.ad} doğrulandı.</p>
        </div>
      ) : (
        basvuru?.durum !== "beklemede" && (
          <Bolum baslik={basvuru ? "Yeniden başvurun" : "Başvuru yapın"}>
            <BasvuruFormu />
          </Bolum>
        )
      )}
    </>
  );
}

function Bilgi({ ad, children }: { ad: string; children: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{ad}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}
