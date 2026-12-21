import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SohbetSatiri } from "@/components/mesaj/sohbet-satiri";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Sayfalar } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { Button } from "@/components/ui/button";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { sohbetlerimiOku } from "@/lib/mesaj/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Mesajlar" };

const YOL = "/mesajlar";

export default function MesajlarSayfasi({ searchParams }: PageProps<"/mesajlar">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="Mesajlar">
        Teklif ve anlaşmalarınız üzerinden yaptığınız yazışmalar.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} etiket="Mesajlarınız yükleniyor…" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/mesajlar">, "searchParams">) {
  const [oturum, { imlec: hamImlec }] = await Promise.all([oturumIste(YOL), searchParams]);
  const { kullaniciId } = oturum;
  const imlec = imlecOku(hamImlec);
  const { sohbetler, sonraki } = await sohbetlerimiOku({ kullaniciId, imlec });
  const alici = rolVarMi(oturum, "alici");

  return (
    <>
      {sohbetler.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {sohbetler.map((sohbet) => (
            <li key={sohbet.id}>
              <SohbetSatiri sohbet={sohbet} kullaniciId={kullaniciId} />
            </li>
          ))}
        </ul>
      ) : imlec ? (
        <BosDurum
          baslik="Daha eski yazışma yok"
          aciklama="Listenin sonuna geldiniz. En son yazışmalarınız listenin başındadır."
        />
      ) : (
        <BosDurum
          baslik="Henüz mesajınız yok"
          aciklama={
            alici
              ? "Talebinize gelen bir teklifin yanındaki “Mesaj yaz” düğmesiyle firmaya yazabilirsiniz."
              : "Verdiğiniz bir teklifin altındaki “Mesaj yaz” düğmesiyle alıcıya yazabilirsiniz."
          }
          eylem={
            <Button asChild>
              <Link href={alici ? "/akis?liste=benim" : "/tekliflerim"}>
                {alici ? "İlanlarıma git" : "Tekliflerime git"}
              </Link>
            </Button>
          }
        />
      )}
      <Sayfalar
        ad="yazışmalar"
        basYolu={imlec && YOL}
        sonrakiYol={sonraki && `${YOL}?imlec=${encodeURIComponent(sonraki)}`}
      />
    </>
  );
}
