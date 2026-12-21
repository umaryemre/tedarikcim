import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdimCubugu } from "@/components/anlasma/adim-cubugu";
import { GecisDugmesi } from "@/components/anlasma/gecis-dugmesi";
import { KaporaBolumu, ParaNotu } from "@/components/anlasma/kapora-bolumu";
import { KaporaFormu } from "@/components/anlasma/kapora-formu";
import { AnlasmaDurumuRozeti } from "@/components/anlasma/rozetler";
import { ZamanCizelgesi } from "@/components/anlasma/zaman-cizelgesi";
import { SohbetDugmesi } from "@/components/mesaj/sohbet-dugmesi";
import { Bilgi } from "@/components/ortak/bilgi";
import { Bolum } from "@/components/ortak/bolum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { SonucIletisi } from "@/components/ortak/sonuc-iletisi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { kalipYaz, numuneYaz } from "@/components/teklif/teklif-degerleri";
import { Button } from "@/components/ui/button";
import {
  adimlar,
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
import { gunYaz, paraYaz, sayiYaz, tarihYaz } from "@/lib/bicim";
import { toplamMaliyet } from "@/lib/teklif/kurallar";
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
          {ben === "alici" ? `Firma: ${anlasma.saglayici_ad}` : `Alıcı: ${anlasma.alici_ad}`}
        </SayfaBasligi>
        <AnlasmaDurumuRozeti durum={anlasma.durum} />
        <SohbetDugmesi
          teklifId={anlasma.teklif_id}
          kime={ben === "alici" ? anlasma.saglayici_ad : anlasma.alici_ad}
        />
      </div>

      <SiradakiAdim
        {...veri}
        eylemler={eylemler.filter((eylem) => !YAN_EYLEMLER.includes(eylem))}
      />
      <KaporaBolumu anlasma={anlasma} notGoster={!eylemler.includes("kapora_gonder")} />
      <Kosullar {...veri} />
      <ZamanCizelgesi {...veri} />

      {yanEylemler.length > 0 && (
        <Bolum baslik="Sorun mu var?">
          <p>
            {!yanEylemler.includes("iptal")
              ? `Önce ${ben === "alici" ? "firmayla" : "alıcıyla"} konuşmayı deneyin. Çözülmezse itiraz açın; kararı yönetici verir.`
              : yanEylemler.includes("itiraz")
                ? "Kaporayı gönderdiyseniz iptal etmeyin, itiraz açın; kararı yönetici verir. Göndermediyseniz anlaşmadan vazgeçebilirsiniz."
                : "Kapora gönderilmeden anlaşmadan vazgeçebilirsiniz."}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            {yanEylemler.map((eylem) => (
              <Gecis key={eylem} {...veri} eylem={eylem} />
            ))}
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
      {son?.aciklama && (
        <div className="rounded-lg border p-4">
          <p className="text-sm text-muted-foreground">
            {aciklamaBasligi(
              son.yapan_id === anlasma.alici_id ? "alici" : "saglayici",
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
        adimlar={adimlar({ ...anlasma, durulan: son?.onceki_durum })}
        tur={anlasma.tur}
        kimde={taraf ? siraMetni(taraf, anlasma.tur, ben) : undefined}
      />
    </Bolum>
  );
}

/** Anlaşma anında sabitlenen koşullar; ilan sonradan değişse de bunlar değişmez. */
function Kosullar({ anlasma, ben }: AnlasmaVeTaraf) {
  const aciklama = [anlasma.parca_aciklamasi, anlasma.talep_aciklamasi].filter(Boolean).join("\n\n");
  return (
    <Bolum baslik="Anlaşma koşulları">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {anlasma.parca_ad && <Bilgi ad="Parça">{anlasma.parca_ad}</Bilgi>}
        <Bilgi ad="Adet">{sayiYaz(anlasma.adet)}</Bilgi>
        <Bilgi ad="Birim fiyat">{paraYaz(anlasma.birim_fiyat_kurus)}</Bilgi>
        <Bilgi ad="Kalıp maliyeti">{kalipYaz(anlasma.teklif.kalip_maliyeti_kurus)}</Bilgi>
        <Bilgi ad="Numune">
          {numuneYaz(anlasma.numune, anlasma.teklif.numune_ucreti_kurus)}
        </Bilgi>
        <Bilgi ad="Toplam">{paraYaz(toplamMaliyet(anlasma, anlasma.adet))}</Bilgi>
        <Bilgi ad="Teslim süresi">{sayiYaz(anlasma.teklif.sure_gun)} gün</Bilgi>
        <Bilgi ad="Anlaşma tarihi">{tarihYaz(anlasma.olusturulma)}</Bilgi>
      </dl>
      {anlasma.teklif.not_metni && (
        <dl>
          <Bilgi ad="Teklif notu">
            <span className="whitespace-pre-line">{anlasma.teklif.not_metni}</span>
          </Bilgi>
        </dl>
      )}
      {aciklama && (
        <dl>
          <Bilgi ad="Talebin anlaşma anındaki açıklaması">
            <span className="whitespace-pre-line">{aciklama}</span>
          </Bilgi>
        </dl>
      )}
      {ben === "alici" && (
        <Button asChild variant="outline" className="w-full sm:w-fit">
          <Link href={`/gonderi/${anlasma.gonderi_id}`}>
            {anlasma.durum === "iptal" ? "İlana gidip yeniden teklif alın" : "İlanı aç"}
          </Link>
        </Button>
      )}
    </Bolum>
  );
}
