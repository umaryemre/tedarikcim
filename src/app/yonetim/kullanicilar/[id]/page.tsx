import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Bilgi } from "@/components/ortak/bilgi";
import { Bolum } from "@/components/ortak/bolum";
import { FirmaBaglantisi } from "@/components/ortak/firma-baglantisi";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { SonucIletisi } from "@/components/ortak/sonuc-iletisi";
import { YalnizcaYonetici } from "@/components/ortak/yalnizca-yonetici";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { AskiFormu } from "@/components/yonetim/aski-formu";
import { HesapDurumuRozeti } from "@/components/yonetim/hesap-durumu-rozeti";
import { KayitTablosu } from "@/components/yonetim/kayit-tablosu";
import { Button } from "@/components/ui/button";
import { tarihYaz, zamanYaz } from "@/lib/bicim";
import { ROL_ETIKETI } from "@/lib/etiketler";
import { kullaniciDosyasiOku } from "@/lib/yonetim/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Kullanıcı" };

type Ozellikler = PageProps<"/yonetim/kullanicilar/[id]">;

export default function KullaniciSayfasi({ params, searchParams }: Ozellikler) {
  return (
    <Suspense fallback={<Yukleniyor satir={4} etiket="Kullanıcı yükleniyor…" />}>
      <Icerik params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const SONUC_ILETISI: Record<string, string> = {
  askida: "Hesap askıya alındı ve gerekçesi kullanıcıya bildirildi.",
  acildi: "Hesap yeniden açıldı ve kullanıcıya bildirildi.",
};

async function Icerik({ params, searchParams }: Ozellikler) {
  const [{ id }, { sonuc }] = await Promise.all([params, searchParams]);
  const oturum = await oturumIste(`/yonetim/kullanicilar/${id}`);
  if (!rolVarMi(oturum, "yonetici")) return <YalnizcaYonetici />;
  const dosya = await kullaniciDosyasiOku(id);
  if (!dosya) notFound();

  const { kullanici, kayitlar } = dosya;
  const ad = kullanici.ad_soyad || "Ad yazılmamış";
  const askida = kullanici.askiya_alinma !== null;
  const yonetici = kullanici.roller.some(({ rol }) => rol === "yonetici");
  const ileti = typeof sonuc === "string" ? SONUC_ILETISI[sonuc] : undefined;
  return (
    <div className="flex flex-col gap-6">
      {ileti && <SonucIletisi>{ileti}</SonucIletisi>}
      <div className="flex flex-col items-start gap-3">
        <SayfaBasligi baslik={ad} />
        <HesapDurumuRozeti askida={askida} />
      </div>

      <Bolum baslik="Bilgiler">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Bilgi ad="Hesap türü">
            {kullanici.roller.map(({ rol }) => ROL_ETIKETI[rol]).join(", ") || "Seçilmemiş"}
          </Bilgi>
          <Bilgi ad="Telefon">{kullanici.telefon ?? "Yazılmamış"}</Bilgi>
          <Bilgi ad="Firma">
            {kullanici.firma ? <FirmaBaglantisi firma={kullanici.firma} /> : "Yok"}
          </Bilgi>
          <Bilgi ad="Kayıt tarihi">{tarihYaz(kullanici.olusturulma)}</Bilgi>
        </dl>
      </Bolum>

      <Bolum baslik={askida ? "Hesabı yeniden açma" : "Hesabı askıya alma"}>
        {kullanici.askiya_alinma && (
          <p className="whitespace-pre-line wrap-anywhere">
            <strong className="font-semibold">Askıya alındı, {zamanYaz(kullanici.askiya_alinma)}:</strong>{" "}
            {kullanici.aski_gerekcesi}
          </p>
        )}
        {yonetici && !askida ? (
          <p>Yönetici hesabı askıya alınamaz.</p>
        ) : (
          <AskiFormu key={String(askida)} kullaniciId={kullanici.id} ad={ad} askida={askida} />
        )}
      </Bolum>

      <section aria-labelledby="hesap-gecmisi" className="flex flex-col gap-4">
        <h2 id="hesap-gecmisi" className="text-lg font-semibold">
          Hesabın geçmişi
        </h2>
        {kayitlar.length > 0 ? (
          <KayitTablosu kayitlar={kayitlar} hedefGoster={false} />
        ) : (
          <p className="text-muted-foreground">Bu hesap hakkında kayıt yok.</p>
        )}
      </section>

      <Button asChild variant="ghost" className="w-full sm:w-fit">
        <Link href="/yonetim/kullanicilar">Kullanıcılara dön</Link>
      </Button>
    </div>
  );
}
