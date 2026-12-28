import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Lock } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { TeklifFormu } from "@/components/teklif/teklif-formu";
import { Button } from "@/components/ui/button";
import { gunYaz } from "@/lib/bicim";
import { gonderiOku } from "@/lib/gonderi/sorgular";
import { firmaOku } from "@/lib/profil/sorgular";
import { kapsamAcik, kapsamlar, teklifEngeli, type TeklifEngeli } from "@/lib/teklif/kurallar";
import { anlasilanKapsamlariOku, bekleyenTekliflerim } from "@/lib/teklif/sorgular";
import { oturumIste } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Teklif ver" };

type Ozellikler = PageProps<"/gonderi/[id]/teklifler/yeni">;

export default function YeniTeklifSayfasi({ params }: Ozellikler) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Suspense fallback={<Yukleniyor satir={5} />}>
        <Icerik params={params} />
      </Suspense>
    </div>
  );
}

const ENGEL_ACIKLAMASI: Record<Exclude<TeklifEngeli, "oturum">, string> = {
  kendi_ilani: "Kendi ilanınıza teklif veremezsiniz.",
  teklif_alinmaz: "Stok ilanı teklif almaz; yalnızca üretim ve toptan alım talepleri teklif alır.",
  kapali: "Bu ilan kapandığı için yeni teklif almıyor.",
  rol: "Üretim talebine üretici, toptan alım talebine toptancı hesabı teklif verir. Bu işi de yapıyorsanız profilinizden hesap türünüze ekleyin.",
};

async function Icerik({ params }: Pick<Ozellikler, "params">) {
  const { id } = await params;
  const oturum = await oturumIste(`/gonderi/${id}/teklifler/yeni`);
  const gonderi = await gonderiOku(id);
  if (!gonderi) notFound();

  const ilanaDon = (
    <Button asChild>
      <Link href={`/gonderi/${id}`}>İlana dön</Link>
    </Button>
  );
  const verilemez = (aciklama: string, eylem: ReactNode = ilanaDon) => (
    <BosDurum
      baslikEtiketi="h1"
      simge={Lock}
      baslik="Bu ilana teklif veremezsiniz"
      aciklama={aciklama}
      eylem={eylem}
    />
  );
  const engel = teklifEngeli(gonderi, oturum);
  if (engel && engel !== "oturum") return verilemez(ENGEL_ACIKLAMASI[engel]);

  const [anlasilan, tekliflerim, firma] = await Promise.all([
    anlasilanKapsamlariOku(id),
    bekleyenTekliflerim(id, oturum.kullaniciId),
    firmaOku(oturum.kullaniciId),
  ]);
  const acik = kapsamlar(gonderi).filter(
    ({ parcaId }) =>
      kapsamAcik(anlasilan, parcaId) && !tekliflerim.some(({ parca_id }) => parca_id === parcaId),
  );
  if (acik.length === 0) {
    return tekliflerim.length > 0
      ? verilemez(
          "Bu ilanda bekleyen teklifiniz var. Koşulları değiştirmek için teklifinizi düzenleyin.",
          <Button asChild>
            <Link href="/tekliflerim">Tekliflerime git</Link>
          </Button>,
        )
      : verilemez("Bu talep için anlaşma yapıldı; yeni teklif alınmıyor.");
  }

  return (
    <>
      <SayfaBasligi baslik="Teklif ver">{gonderi.baslik}</SayfaBasligi>
      <p>
        Teklifinizi yalnızca talebin sahibi görür. Karar verilene kadar düzenleyebilir ya da geri
        çekebilirsiniz.
      </p>
      {!firma && (
        <p className="rounded-lg border bg-muted p-4">
          Alıcı teklifinizde firma adınızı göremeyecek.{" "}
          <Link
            href="/profil"
            className="rounded-md font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Profilinizden firma ekleyebilirsiniz.
          </Link>
        </p>
      )}
      <TeklifFormu gonderiId={id} kapsamlar={acik} bugun={gunYaz(new Date())} />
    </>
  );
}
