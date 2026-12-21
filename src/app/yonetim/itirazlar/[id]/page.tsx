import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdimCubugu } from "@/components/anlasma/adim-cubugu";
import { KaporaBolumu } from "@/components/anlasma/kapora-bolumu";
import { Kosullar } from "@/components/anlasma/kosullar";
import { AnlasmaDurumuRozeti } from "@/components/anlasma/rozetler";
import { ZamanCizelgesi } from "@/components/anlasma/zaman-cizelgesi";
import { ItirazKaydi } from "@/components/itiraz/itiraz-kaydi";
import { KararFormu } from "@/components/itiraz/karar-formu";
import { MesajBalonu } from "@/components/mesaj/mesaj-balonu";
import { Bolum } from "@/components/ortak/bolum";
import { Sayfalar } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { SonucIletisi } from "@/components/ortak/sonuc-iletisi";
import { YalnizcaYonetici } from "@/components/ortak/yalnizca-yonetici";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { Button } from "@/components/ui/button";
import { adimlar, durulanDurum } from "@/lib/anlasma/kurallar";
import type { AnlasmaAyrintisi } from "@/lib/anlasma/liste";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { ANLASMA_DURUMU_ETIKETI } from "@/lib/etiketler";
import { kararVerebilirMi } from "@/lib/itiraz/kurallar";
import { itirazDosyasiOku, yazismayiOku } from "@/lib/itiraz/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "İtiraz" };

type Ozellikler = PageProps<"/yonetim/itirazlar/[id]">;

export default function ItirazSayfasi({ params, searchParams }: Ozellikler) {
  return (
    <Suspense fallback={<Yukleniyor satir={6} etiket="İtiraz yükleniyor…" />}>
      <Icerik params={params} searchParams={searchParams} />
    </Suspense>
  );
}

/** İtirazın dosyası: iki tarafın yazdıkları, sipariş geçmişi, dekont ve yazışma tek ekranda. */
async function Icerik({ params, searchParams }: Ozellikler) {
  const [{ id }, { sonuc, imlec }] = await Promise.all([params, searchParams]);
  const oturum = await oturumIste(`/yonetim/itirazlar/${id}`);
  if (!rolVarMi(oturum, "yonetici")) return <YalnizcaYonetici />;
  const dosya = await itirazDosyasiOku(id);
  if (!dosya) notFound();

  const { anlasma, itiraz, digerleri } = dosya;
  const durulan = durulanDurum(anlasma.olaylar);
  const kayit = { anlasma, kullaniciId: oturum.kullaniciId };

  return (
    <div className="flex flex-col gap-6">
      {sonuc === "karar" && (
        <SonucIletisi>Karar kaydedildi ve iki tarafa bildirildi.</SonucIletisi>
      )}
      <div className="flex flex-col items-start gap-3">
        <SayfaBasligi baslik={anlasma.baslik}>
          Alıcı: {anlasma.alici_ad} · Firma: {anlasma.saglayici_ad}
        </SayfaBasligi>
        <AnlasmaDurumuRozeti durum={anlasma.durum} />
      </div>

      <Bolum baslik="İtiraz">
        <ItirazKaydi itiraz={itiraz} {...kayit}>
          <p className="text-muted-foreground">Karşı taraf itiraza yanıt vermedi.</p>
        </ItirazKaydi>
      </Bolum>

      <Bolum baslik="Siparişin adımı">
        <AdimCubugu
          adimlar={adimlar({ ...anlasma, durulan })}
          tur={anlasma.tur}
          itirazda={anlasma.durum === "itirazda"}
        />
      </Bolum>
      <KaporaBolumu anlasma={anlasma} notGoster={false} />
      <Suspense key={String(imlec)} fallback={<Yukleniyor satir={4} etiket="Yazışma yükleniyor…" />}>
        <Yazisma itirazId={itiraz.id} anlasma={anlasma} imlec={imlec} />
      </Suspense>
      <ZamanCizelgesi anlasma={anlasma} ben={null} />
      <Kosullar anlasma={anlasma} ben={null} />

      {digerleri.length > 0 && (
        <Bolum baslik="Bu siparişin diğer itirazları">
          <ul className="flex flex-col divide-y">
            {digerleri.map((diger) => (
              <li key={diger.id} className="py-6 first:pt-0 last:pb-0">
                <ItirazKaydi itiraz={diger} {...kayit} />
              </li>
            ))}
          </ul>
        </Bolum>
      )}

      {itiraz.durum !== "karara_baglandi" && (
        <Bolum baslik="Karar">
          {kararVerebilirMi(itiraz, anlasma, oturum.kullaniciId) ? (
            <KararFormu
              itirazId={itiraz.id}
              oncekiAdim={ANLASMA_DURUMU_ETIKETI[durulan ?? "anlasildi"]}
              yanitVar={itiraz.yanit !== null}
            />
          ) : (
            <p>Bu siparişin tarafı olduğunuz için kararı başka bir yönetici vermelidir.</p>
          )}
        </Bolum>
      )}

      <Button asChild variant="ghost" className="w-full sm:w-fit">
        <Link href="/yonetim/itirazlar">İtirazlara dön</Link>
      </Button>
    </div>
  );
}

/** Tarafların mesajları. Yöneticinin bu okuması işlem kaydına yazılır. */
async function Yazisma({
  itirazId,
  anlasma,
  imlec: ham,
}: {
  itirazId: string;
  anlasma: AnlasmaAyrintisi;
  imlec: unknown;
}) {
  const imlec = imlecOku(ham);
  const { mesajlar, sonraki } = await yazismayiOku({ itirazId, imlec });
  const yol = `/yonetim/itirazlar/${itirazId}`;
  return (
    <Bolum baslik="Yazışma">
      <p className="text-sm text-muted-foreground">
        Yazışmayı itiraz açıldığı için görüyorsunuz; her açılış işlem kaydına yazılır.
      </p>
      {mesajlar.length > 0 ? (
        <ol className="flex flex-col gap-4">
          {mesajlar.map((mesaj) => {
            const alici = mesaj.gonderen_id === anlasma.alici_id;
            return (
              <MesajBalonu
                key={mesaj.id}
                benim={!alici}
                gonderen={alici ? `${anlasma.alici_ad} (alıcı)` : anlasma.saglayici_ad}
                icerik={mesaj.icerik}
                zaman={mesaj.olusturulma}
              />
            );
          })}
        </ol>
      ) : (
        <p>{imlec ? "Daha eski mesaj yok." : "Taraflar uygulamada yazışmamış."}</p>
      )}
      <Sayfalar
        ad="mesajlar"
        basYolu={imlec && yol}
        sonrakiYol={sonraki && `${yol}?imlec=${encodeURIComponent(sonraki)}`}
      />
    </Bolum>
  );
}
