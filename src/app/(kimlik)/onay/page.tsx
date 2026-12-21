import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Unlink } from "lucide-react";
import { OnayFormu } from "@/components/kimlik/formlar";
import { BosDurum } from "@/components/ortak/bos-durum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { Button } from "@/components/ui/button";
import { onaySemasi } from "@/lib/kimlik/sema";

export const metadata: Metadata = { title: "Bağlantıyı onayla", referrer: "no-referrer" };

export default function OnaySayfasi({ searchParams }: PageProps<"/onay">) {
  return (
    <Suspense fallback={<Yukleniyor satir={1} />}>
      <Icerik searchParams={searchParams} />
    </Suspense>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/onay">, "searchParams">) {
  const girdi = onaySemasi.safeParse(await searchParams);
  if (!girdi.success) {
    return (
      <BosDurum
        baslikEtiketi="h1"
        simge={Unlink}
        baslik="Bağlantı eksik ya da hatalı"
        aciklama="E-postadaki bağlantının tamamını açtığınızdan emin olun ya da yeni bir bağlantı isteyin."
        eylem={
          <Button asChild>
            <Link href="/parola-sifirla">Parola bağlantısı iste</Link>
          </Button>
        }
      />
    );
  }
  const { token_hash, type } = girdi.data;
  return (
    <>
      <SayfaBasligi baslik={type === "email" ? "E-posta adresinizi onaylayın" : "Parolanızı yenileyin"}>
        {type === "email"
          ? "Hesabınızı açmak için aşağıdaki düğmeye basın."
          : "Yeni parolanızı belirlemek için devam edin."}
      </SayfaBasligi>
      <OnayFormu tokenHash={token_hash} tur={type} />
    </>
  );
}
