import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { IZGARA } from "@/components/gonderi/gonderi-karti";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Sayfalar } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { SonucIletisi } from "@/components/ortak/sonuc-iletisi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { VerilenTeklifKarti } from "@/components/teklif/verilen-teklif-karti";
import { Button } from "@/components/ui/button";
import { gunYaz } from "@/lib/bicim";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { verilenTeklifleriOku } from "@/lib/teklif/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Verdiğim teklifler" };

const YOL = "/tekliflerim";

const SONUC_ILETISI: Record<string, string> = {
  verildi: "Teklifiniz alıcıya gönderildi.",
  guncellendi: "Teklifiniz güncellendi.",
};

export default function TekliflerimSayfasi({ searchParams }: PageProps<"/tekliflerim">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="Verdiğim teklifler">
        Karar verilmemiş teklifinizi düzenleyebilir ya da geri çekebilirsiniz.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} etiket="Teklifleriniz yükleniyor…" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/tekliflerim">, "searchParams">) {
  const [oturum, { imlec: hamImlec, sonuc }] = await Promise.all([oturumIste(YOL), searchParams]);
  const imlec = imlecOku(hamImlec);
  const { teklifler, sonraki } = await verilenTeklifleriOku({ verenId: oturum.kullaniciId, imlec });
  const ileti = typeof sonuc === "string" ? SONUC_ILETISI[sonuc] : undefined;
  const bugun = gunYaz(new Date());

  return (
    <>
      {ileti && <SonucIletisi>{ileti}</SonucIletisi>}
      {teklifler.length > 0 ? (
        <ul className={IZGARA}>
          {teklifler.map((teklif) => (
            <li key={teklif.id} className="min-w-0">
              <VerilenTeklifKarti teklif={teklif} bugun={bugun} />
            </li>
          ))}
        </ul>
      ) : imlec ? (
        <BosDurum
          baslik="Daha eski teklif yok"
          aciklama="Listenin sonuna geldiniz. En yeni teklifleriniz listenin başındadır."
        />
      ) : (
        <BosDurum
          baslik="Henüz teklif vermediniz"
          aciklama={
            rolVarMi(oturum, "uretici", "toptanci")
              ? "Akıştaki uygun bir talebi açıp teklif verin; teklifiniz ve durumu burada görünür."
              : "Teklifi üretici ve toptancı hesapları verir. Bu işleri yapıyorsanız profilinizden hesap türünüze ekleyin."
          }
          eylem={
            <Button asChild>
              <Link href="/akis">Akışa git</Link>
            </Button>
          }
        />
      )}
      <Sayfalar
        ad="teklifler"
        basYolu={imlec && YOL}
        sonrakiYol={sonraki && `${YOL}?imlec=${encodeURIComponent(sonraki)}`}
      />
    </>
  );
}
