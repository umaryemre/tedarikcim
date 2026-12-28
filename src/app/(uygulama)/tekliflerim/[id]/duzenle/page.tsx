import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Lock } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { TeklifFormu } from "@/components/teklif/teklif-formu";
import { Button } from "@/components/ui/button";
import { gunYaz, sayiYaz } from "@/lib/bicim";
import { TAMAMI } from "@/lib/teklif/kurallar";
import { duzenlenecekTeklif } from "@/lib/teklif/sorgular";
import { oturumIste } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Teklifi düzenle" };

type Ozellikler = PageProps<"/tekliflerim/[id]/duzenle">;

export default function TeklifDuzenleSayfasi({ params }: Ozellikler) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Suspense fallback={<Yukleniyor satir={5} />}>
        <Icerik params={params} />
      </Suspense>
    </div>
  );
}

async function Icerik({ params }: Pick<Ozellikler, "params">) {
  const { id } = await params;
  const oturum = await oturumIste(`/tekliflerim/${id}/duzenle`);
  const teklif = await duzenlenecekTeklif(id, oturum.kullaniciId);
  // Başkasının teklifi ile karar verilmiş teklif aynı ekranı görür.
  if (!teklif?.gonderi) {
    return (
      <BosDurum
        baslikEtiketi="h1"
        simge={Lock}
        baslik="Bu teklif düzenlenemez"
        aciklama="Teklif hakkında karar verilmiş, teklif geri çekilmiş ya da ilan kaldırılmış olabilir."
        eylem={
          <Button asChild>
            <Link href="/tekliflerim">Tekliflerime dön</Link>
          </Button>
        }
      />
    );
  }

  const { gonderi, parca } = teklif;
  const kapsam = {
    parcaId: parca?.id ?? null,
    ad: parca?.ad ?? TAMAMI,
    adet: parca?.adet ?? gonderi.adet,
  };
  return (
    <>
      <SayfaBasligi baslik="Teklifi düzenle">{gonderi.baslik}</SayfaBasligi>
      <p className="wrap-anywhere">
        <span className="text-muted-foreground">Kapsam:</span>{" "}
        {parca ? `Parça: ${kapsam.ad}` : kapsam.ad}, {sayiYaz(kapsam.adet)} adet
      </p>
      <TeklifFormu
        gonderiId={gonderi.id}
        kapsamlar={[kapsam]}
        bugun={gunYaz(new Date())}
        teklif={teklif}
      />
    </>
  );
}
