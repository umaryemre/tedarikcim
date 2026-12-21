import type { Metadata } from "next";
import { Suspense } from "react";
import { BellOff } from "lucide-react";
import { BildirimSatiri } from "@/components/bildirim/bildirim-satiri";
import { TumunuOkunduDugmesi } from "@/components/bildirim/tumunu-okundu-dugmesi";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Sayfalar } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { bildirimlerimiOku, okunmamisBildirimSayisi } from "@/lib/bildirim/sorgular";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { oturumIste } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Bildirimler" };

const YOL = "/bildirimler";

export default function BildirimlerSayfasi({ searchParams }: PageProps<"/bildirimler">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="Bildirimler">
        Teklif, sipariş ve mesajlarınızdaki gelişmeler. Basınca ilgili kayıt açılır.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} etiket="Bildirimleriniz yükleniyor…" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/bildirimler">, "searchParams">) {
  const [{ kullaniciId }, { imlec: hamImlec }] = await Promise.all([oturumIste(YOL), searchParams]);
  const imlec = imlecOku(hamImlec);
  const [{ bildirimler, sonraki }, okunmamis] = await Promise.all([
    bildirimlerimiOku({ kullaniciId, imlec }),
    okunmamisBildirimSayisi(kullaniciId),
  ]);

  return (
    <>
      {(okunmamis ?? 0) > 0 && <TumunuOkunduDugmesi />}
      {bildirimler.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {bildirimler.map((bildirim) => (
            <li key={bildirim.id}>
              <BildirimSatiri bildirim={bildirim} />
            </li>
          ))}
        </ul>
      ) : imlec ? (
        <BosDurum
          simge={BellOff}
          baslik="Daha eski bildirim yok"
          aciklama="Listenin sonuna geldiniz. En yeni bildirimler listenin başındadır."
        />
      ) : (
        <BosDurum
          simge={BellOff}
          baslik="Henüz bildiriminiz yok"
          aciklama="Yeni teklif, teklif kararı, sipariş adımı ve mesaj geldiğinde burada görünür."
        />
      )}
      <Sayfalar
        ad="bildirimler"
        basYolu={imlec && YOL}
        sonrakiYol={sonraki && `${YOL}?imlec=${encodeURIComponent(sonraki)}`}
      />
    </>
  );
}
