import type { Metadata } from "next";
import Form from "next/form";
import { Suspense } from "react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Sekme } from "@/components/ortak/liste-gezinme";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { YalnizcaYonetici } from "@/components/ortak/yalnizca-yonetici";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { HesapDurumuRozeti } from "@/components/yonetim/hesap-durumu-rozeti";
import { ListeGezinme, SatirBaglantisi, YonetimTablosu } from "@/components/yonetim/yonetim-tablosu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { tarihYaz } from "@/lib/bicim";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { ROL_ETIKETI } from "@/lib/etiketler";
import { EN_UZUN_ARAMA } from "@/lib/gonderi/filtre";
import { kullaniciFiltresiOku, kullanicilarAdresi } from "@/lib/yonetim/sema";
import { kullanicilariListele } from "@/lib/yonetim/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Kullanıcılar" };

const YOL = "/yonetim/kullanicilar";

export default function KullanicilarSayfasi({ searchParams }: PageProps<"/yonetim/kullanicilar">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="Kullanıcılar">
        Hesabı askıya almak ya da yeniden açmak için kullanıcıyı açın.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={5} etiket="Kullanıcılar yükleniyor…" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/yonetim/kullanicilar">, "searchParams">) {
  const [oturum, parametreler] = await Promise.all([oturumIste(YOL), searchParams]);
  if (!rolVarMi(oturum, "yonetici")) return <YalnizcaYonetici />;

  const filtre = kullaniciFiltresiOku(parametreler);
  const imlec = imlecOku(parametreler.imlec);
  const { kullanicilar, sonraki } = await kullanicilariListele({ filtre, imlec });
  return (
    <>
      <Form
        key={kullanicilarAdresi(filtre)}
        action={YOL}
        role="search"
        className="flex flex-col gap-2 rounded-lg border bg-card p-4"
      >
        <Label htmlFor="kullanici-ara">Ad ya da firma adı</Label>
        <div className="flex gap-2">
          <Input
            id="kullanici-ara"
            name="ara"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={EN_UZUN_ARAMA}
            defaultValue={filtre.ara}
          />
          {filtre.askida && <input type="hidden" name="askida" value="1" />}
          <Button type="submit">Ara</Button>
        </div>
      </Form>
      <nav aria-label="Kullanıcı listeleri" className="flex flex-wrap gap-2">
        <Sekme ad="Hepsi" yol={kullanicilarAdresi({ ...filtre, askida: false })} etkin={!filtre.askida} />
        <Sekme ad="Askıdakiler" yol={kullanicilarAdresi({ ...filtre, askida: true })} etkin={filtre.askida} />
      </nav>
      {kullanicilar.length === 0 ? (
        <BosDurum
          baslik={imlec ? "Başka kullanıcı yok" : filtre.askida && !filtre.ara ? "Askıda hesap yok" : "Kullanıcı bulunamadı"}
          aciklama={
            imlec
              ? "Listenin sonuna geldiniz."
              : filtre.ara
                ? "Adın ya da firma adının baş harflerini yazarak yeniden arayın."
                : "Askıya aldığınız hesaplar burada görünür."
          }
        />
      ) : (
        <YonetimTablosu
          aciklama="Kullanıcılar"
          satirlar={kullanicilar}
          sutunlar={[
            {
              ad: "Kullanıcı",
              icerik: ({ id, ad_soyad }) => (
                <SatirBaglantisi yol={`${YOL}/${id}`}>{ad_soyad || "Ad yazılmamış"}</SatirBaglantisi>
              ),
            },
            { ad: "Firma", icerik: ({ firma }) => firma?.ad ?? "Yok" },
            {
              ad: "Hesap türü",
              icerik: ({ roller }) => roller.map(({ rol }) => ROL_ETIKETI[rol]).join(", ") || "Seçilmemiş",
            },
            { ad: "Kayıt tarihi", icerik: ({ olusturulma }) => tarihYaz(olusturulma) },
            { ad: "Durum", icerik: (k) => <HesapDurumuRozeti askida={k.askiya_alinma !== null} /> },
          ]}
        />
      )}
      <ListeGezinme
        ad="kullanıcılar"
        basYolu={imlec && kullanicilarAdresi(filtre)}
        sonrakiYol={sonraki && kullanicilarAdresi(filtre, sonraki)}
      />
    </>
  );
}
