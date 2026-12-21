import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AnlasmaKarti } from "@/components/anlasma/anlasma-karti";
import { IZGARA } from "@/components/gonderi/gonderi-karti";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Sayfalar } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { Button } from "@/components/ui/button";
import { listeImleciOku, type ListedekiAnlasma } from "@/lib/anlasma/liste";
import { anlasmalarimiOku } from "@/lib/anlasma/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Anlaşmalarım" };

const YOL = "/anlasmalar";

export default function AnlasmalarSayfasi({ searchParams }: PageProps<"/anlasmalar">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="Anlaşmalarım">
        Kabul edilen tekliflerin siparişleri. Sizin adımınızı bekleyenler önde gelir.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} etiket="Anlaşmalarınız yükleniyor…" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function Liste({
  baslik,
  anlasmalar,
  kullaniciId,
}: {
  baslik: string;
  anlasmalar: ListedekiAnlasma[];
  kullaniciId: string;
}) {
  if (anlasmalar.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{baslik}</h2>
      <ul className={IZGARA}>
        {anlasmalar.map((anlasma) => (
          <li key={anlasma.id} className="min-w-0">
            <AnlasmaKarti anlasma={anlasma} kullaniciId={kullaniciId} />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/anlasmalar">, "searchParams">) {
  const [oturum, { imlec }] = await Promise.all([oturumIste(YOL), searchParams]);
  const { kullaniciId } = oturum;
  const konum = listeImleciOku(imlec);
  const { anlasmalar, sonraki } = await anlasmalarimiOku({ kullaniciId, konum });
  const bendeMi = ({ sira_kimde }: ListedekiAnlasma) => sira_kimde === kullaniciId;

  return (
    <>
      {anlasmalar.length > 0 ? (
        <>
          <Liste
            baslik="Sizi bekleyenler"
            anlasmalar={anlasmalar.filter(bendeMi)}
            kullaniciId={kullaniciId}
          />
          <Liste
            baslik="Diğer anlaşmalar"
            anlasmalar={anlasmalar.filter((anlasma) => !bendeMi(anlasma))}
            kullaniciId={kullaniciId}
          />
        </>
      ) : konum ? (
        <BosDurum
          baslik="Daha eski anlaşma yok"
          aciklama="Listenin sonuna geldiniz. Sizi bekleyen anlaşmalar listenin başındadır."
        />
      ) : (
        <BosDurum
          baslik="Henüz anlaşmanız yok"
          aciklama={
            rolVarMi(oturum, "alici")
              ? "Talebinize gelen bir teklifi kabul ettiğinizde sipariş burada açılır ve adım adım izlenir."
              : "Alıcı teklifinizi kabul ettiğinde sipariş burada açılır ve adım adım izlenir."
          }
          eylem={
            <Button asChild>
              <Link href={rolVarMi(oturum, "alici") ? "/akis?liste=benim" : "/tekliflerim"}>
                {rolVarMi(oturum, "alici") ? "İlanlarıma git" : "Tekliflerime git"}
              </Link>
            </Button>
          }
        />
      )}
      <Sayfalar
        ad="anlaşmalar"
        basYolu={konum && YOL}
        sonrakiYol={sonraki && `${YOL}?imlec=${encodeURIComponent(sonraki)}`}
      />
    </>
  );
}
