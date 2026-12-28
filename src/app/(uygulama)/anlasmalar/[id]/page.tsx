import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdimCubugu } from "@/components/anlasma/adim-cubugu";
import { Kosullar } from "@/components/anlasma/kosullar";
import { GecisDugmesi } from "@/components/anlasma/gecis-dugmesi";
import { KaporaBolumu, ParaNotu } from "@/components/anlasma/kapora-bolumu";
import { KaporaFormu } from "@/components/anlasma/kapora-formu";
import { AnlasmaDurumuRozeti } from "@/components/anlasma/rozetler";
import { ZamanCizelgesi } from "@/components/anlasma/zaman-cizelgesi";
import { ItirazBolumu } from "@/components/itiraz/itiraz-bolumu";
import { ItirazFormu } from "@/components/itiraz/itiraz-formu";
import { SohbetDugmesi } from "@/components/mesaj/sohbet-dugmesi";
import { Bolum } from "@/components/ortak/bolum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { SonucIletisi } from "@/components/ortak/sonuc-iletisi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { PuanBolumu } from "@/components/puan/puan-bolumu";
import { Button } from "@/components/ui/button";
import {
  adimlar,
  durulanDurum,
  EYLEMLER,
  gerekceGerekli,
  siradakiTaraf,
  YAN_EYLEMLER,
  yapilabilirler,
  type Eylem,
  type Taraf,
} from "@/lib/anlasma/kurallar";
import type { AnlasmaAyrintisi } from "@/lib/anlasma/liste";
import { aciklamaBasligi, durumCumlesi, eylemMetni, siraMetni } from "@/lib/anlasma/metin";
import { anlasmaOku } from "@/lib/anlasma/sorgular";
import { gunYaz, paraYaz } from "@/lib/bicim";
import { anlasmaItirazlariniOku } from "@/lib/itiraz/sorgular";
import { anlasmaPuanlariniOku, firmaYoluOku } from "@/lib/puan/sorgular";
import { oturumIste } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Sipariş" };

type Ozellikler = PageProps<"/anlasmalar/[id]">;
type AnlasmaVeTaraf = { anlasma: AnlasmaAyrintisi; ben: Taraf };

export default function AnlasmaSayfasi({ params, searchParams }: Ozellikler) {
  return (
    <Suspense fallback={<Yukleniyor satir={6} etiket="Sipariş yükleniyor…" />}>
      <Icerik params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function sonucIletisi(sonuc: unknown, { anlasma, ben }: AnlasmaVeTaraf): string | null {
  if (sonuc === "kabul") return "Teklifi kabul ettiniz ve anlaşma oluştu.";
  if (sonuc === "kapora_gonder") return "Kaporayı gönderdiğiniz kaydedildi.";
  if (sonuc === "itiraz_yaniti") return "Yanıtınız kaydedildi ve karşı tarafa bildirildi.";
  if (sonuc === "puan") return "Puanınız kaydedildi.";
  const eylem = EYLEMLER.find((ad) => ad === sonuc);
  if (!eylem || eylem === "kapora_gonder") return null;
  return eylemMetni(eylem, { tur: anlasma.tur, ben }).ileti;
}

async function Icerik({ params, searchParams }: Ozellikler) {
  const [{ id }, { sonuc }] = await Promise.all([params, searchParams]);
  const oturum = await oturumIste(`/anlasmalar/${id}`);
  const veri = await anlasmaOku(id, oturum.kullaniciId);
  if (!veri) notFound();

  const { anlasma, ben } = veri;
  const karsi = ben === "alici"
    ? { ad: anlasma.saglayici_ad, id: anlasma.saglayici_id }
    : { ad: anlasma.alici_ad, id: anlasma.alici_id };
  const [firmaYolu, itirazlar, puanlar] = await Promise.all([
    firmaYoluOku(karsi.id),
    anlasmaItirazlariniOku(anlasma.id),
    anlasma.durum === "tamamlandi" ? anlasmaPuanlariniOku(anlasma.id) : null,
  ]);
  const ileti = sonucIletisi(sonuc, veri);
  const eylemler = yapilabilirler(
    { ...anlasma, kaporaBildirildi: anlasma.kaporalar.length > 0 },
    ben,
  );
  const yanEylemler = eylemler.filter((eylem) => YAN_EYLEMLER.includes(eylem));

  return (
    <div className="flex flex-col gap-6">
      {/* Art arda yapılan adımda ileti yeniden bağlanır ve adresi temizler. */}
      {ileti && <SonucIletisi key={anlasma.guncellenme}>{ileti}</SonucIletisi>}
      <div className="flex flex-col items-start gap-3">
        <SayfaBasligi baslik={anlasma.baslik}>
          {ben === "alici" ? "Firma: " : "Alıcı: "}
          {firmaYolu ? (
            <Link href={firmaYolu} className="text-primary underline underline-offset-4">
              {karsi.ad}
            </Link>
          ) : (
            karsi.ad
          )}
        </SayfaBasligi>
        <AnlasmaDurumuRozeti durum={anlasma.durum} />
        <SohbetDugmesi
          teklifId={anlasma.teklif_id}
          kime={karsi.ad}
        />
      </div>

      <SiradakiAdim
        {...veri}
        eylemler={eylemler.filter((eylem) => !YAN_EYLEMLER.includes(eylem))}
      />
      {puanlar && <PuanBolumu {...veri} puanlar={puanlar} />}
      <ItirazBolumu {...veri} itirazlar={itirazlar} />
      <KaporaBolumu anlasma={anlasma} notGoster={!eylemler.includes("kapora_gonder")} />
      <Kosullar {...veri} />
      <ZamanCizelgesi {...veri} />

      {yanEylemler.length > 0 && (
        <Bolum baslik="Sorun mu var?">
          <p>
            {!yanEylemler.includes("iptal")
              ? `Önce ${ben === "alici" ? "firmayla" : "alıcıyla"} konuşmayı deneyin. Çözülmezse itiraz açın: sipariş durur, kararı yönetici verir.`
              : yanEylemler.includes("itiraz")
                ? "Kaporayı gönderdiyseniz iptal etmeyin, itiraz açın: sipariş durur, kararı yönetici verir. Göndermediyseniz anlaşmadan vazgeçebilirsiniz."
                : "Kapora gönderilmeden anlaşmadan vazgeçebilirsiniz."}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            {yanEylemler.map((eylem) =>
              eylem === "itiraz" ? (
                <ItirazFormu
                  key={eylem}
                  anlasmaId={anlasma.id}
                  surum={anlasma.guncellenme}
                  metin={eylemMetni(eylem, { tur: anlasma.tur, ben })}
                />
              ) : (
                <Gecis key={eylem} {...veri} eylem={eylem} />
              ),
            )}
          </div>
        </Bolum>
      )}

      <Button asChild variant="ghost" className="w-full sm:w-fit">
        <Link href="/anlasmalar">Anlaşmalarıma dön</Link>
      </Button>
    </div>
  );
}

function Gecis({
  anlasma,
  ben,
  eylem,
  tur,
}: AnlasmaVeTaraf & { eylem: Eylem; tur?: "default" | "outline" }) {
  if (eylem === "kapora_gonder") return null;
  return (
    <GecisDugmesi
      anlasmaId={anlasma.id}
      surum={anlasma.guncellenme}
      eylem={eylem}
      metin={eylemMetni(eylem, { tur: anlasma.tur, ben })}
      gerekceli={gerekceGerekli(eylem)}
      tur={tur}
    />
  );
}

/** Şimdi ne olacak, sıra kimde; sırası gelen tarafa eylemi. Adım çubuğu hep görünür. */
function SiradakiAdim({ anlasma, ben, eylemler }: AnlasmaVeTaraf & { eylemler: Eylem[] }) {
  const son = anlasma.olaylar.at(0);
  const taraf = siradakiTaraf(anlasma);
  return (
    <Bolum baslik="Sıradaki adım">
      <p className="font-semibold">{durumCumlesi({ ...anlasma, ben })}</p>
      {/* İtirazın açıklaması kendi bölümündedir. */}
      {son?.aciklama && anlasma.durum !== "itirazda" && (
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">
            {aciklamaBasligi(
              son.yapan_id === anlasma.alici_id
                ? "alici"
                : son.yapan_id === anlasma.saglayici_id
                  ? "saglayici"
                  : null,
              anlasma.tur,
              ben,
            )}
          </p>
          <p className="whitespace-pre-line wrap-anywhere">{son.aciklama}</p>
        </div>
      )}
      {eylemler.includes("kapora_gonder") && (
        <>
          <p>
            Göndermeniz gereken kapora:{" "}
            <strong className="tabular-nums">{paraYaz(anlasma.kapora_tutari_kurus)}</strong>. Hesap
            bilgisini “Mesaj yaz” ile firmadan isteyin ve hesap adının firmaya ait olduğunu kontrol edin.
          </p>
          <ParaNotu />
          <KaporaFormu
            anlasmaId={anlasma.id}
            surum={anlasma.guncellenme}
            enErken={gunYaz(new Date(anlasma.olusturulma))}
            bugun={gunYaz(new Date())}
          />
        </>
      )}
      <div className="flex flex-col gap-2 empty:hidden sm:flex-row">
        {eylemler
          .filter((eylem) => eylem !== "kapora_gonder")
          .map((eylem, sira) => (
            <Gecis
              key={eylem}
              anlasma={anlasma}
              ben={ben}
              eylem={eylem}
              tur={sira === 0 ? "default" : "outline"}
            />
          ))}
      </div>
      <AdimCubugu
        adimlar={adimlar({ ...anlasma, durulan: durulanDurum(anlasma.olaylar) })}
        itirazda={anlasma.durum === "itirazda"}
        tur={anlasma.tur}
        kimde={taraf ? siraMetni(taraf, anlasma.tur, ben) : undefined}
      />
    </Bolum>
  );
}
