import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { SECIM_SINIFI } from "@/components/ortak/alan";
import { BosDurum } from "@/components/ortak/bos-durum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { YalnizcaYonetici } from "@/components/ortak/yalnizca-yonetici";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { KayitTablosu } from "@/components/yonetim/kayit-tablosu";
import { ListeGezinme } from "@/components/yonetim/yonetim-tablosu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { imlecOku } from "@/lib/dogrulama/kurallar";
import { EN_UZUN_ARAMA } from "@/lib/gonderi/filtre";
import { kayitAdresi, kayitFiltresiOku, type KayitFiltresi } from "@/lib/islem-kaydi/filtre";
import { EYLEM_ETIKETI } from "@/lib/islem-kaydi/metin";
import { kayitlariListele } from "@/lib/islem-kaydi/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "İşlem kaydı" };

const YOL = "/yonetim/islem-kaydi";

export default function IslemKaydiSayfasi({ searchParams }: PageProps<"/yonetim/islem-kaydi">) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="İşlem kaydı">
        Yönetici kararları, rol değişiklikleri ve teklif kararları. Kayıtlar değiştirilemez ve silinemez.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={6} etiket="İşlem kaydı yükleniyor…" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<PageProps<"/yonetim/islem-kaydi">, "searchParams">) {
  const [oturum, parametreler] = await Promise.all([oturumIste(YOL), searchParams]);
  if (!rolVarMi(oturum, "yonetici")) return <YalnizcaYonetici />;

  const filtre = kayitFiltresiOku(parametreler);
  const imlec = imlecOku(parametreler.imlec);
  const { kayitlar, sonraki } = await kayitlariListele({ filtre, imlec });
  const suzuluyor = Object.values(filtre).some(Boolean);
  const tarihTers = Boolean(filtre.baslangic && filtre.bitis && filtre.baslangic > filtre.bitis);
  return (
    <>
      <Filtre key={kayitAdresi(filtre)} filtre={filtre} suzuluyor={suzuluyor} />
      {kayitlar.length === 0 ? (
        <BosDurum
          baslik={imlec ? "Başka kayıt yok" : suzuluyor ? "Bu filtreye uyan kayıt yok" : "Henüz kayıt yok"}
          aciklama={
            tarihTers
              ? "Başlangıç tarihi bitişten sonra. Tarihleri düzeltip yeniden deneyin."
              : imlec
                ? "Listenin sonuna geldiniz."
                : suzuluyor
                  ? "Filtrelerden birini kaldırıp yeniden deneyin."
                  : "Kararlar verildikçe burada görünür."
          }
        />
      ) : (
        <KayitTablosu kayitlar={kayitlar} />
      )}
      <ListeGezinme
        ad="kayıtlar"
        basYolu={imlec && kayitAdresi(filtre)}
        sonrakiYol={sonraki && kayitAdresi(filtre, sonraki)}
      />
    </>
  );
}

function Filtre({ filtre, suzuluyor }: { filtre: KayitFiltresi; suzuluyor: boolean }) {
  return (
    <Form action={YOL} role="search" className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="kayit-kisi">Yapan kişi ya da firması</Label>
          <Input
            id="kayit-kisi"
            name="kisi"
            type="search"
            autoComplete="off"
            maxLength={EN_UZUN_ARAMA}
            defaultValue={filtre.kisi}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="kayit-eylem">İşlem</Label>
          <select id="kayit-eylem" name="eylem" defaultValue={filtre.eylem} className={SECIM_SINIFI}>
            <option value="">Bütün işlemler</option>
            {Object.entries(EYLEM_ETIKETI).map(([deger, etiket]) => (
              <option key={deger} value={deger}>
                {etiket}
              </option>
            ))}
          </select>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="kayit-baslangic">Başlangıç tarihi</Label>
          <Input id="kayit-baslangic" name="baslangic" type="date" defaultValue={filtre.baslangic} />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="kayit-bitis">Bitiş tarihi</Label>
          <Input id="kayit-bitis" name="bitis" type="date" defaultValue={filtre.bitis} />
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit">Filtrele</Button>
        {suzuluyor && (
          <Button asChild variant="ghost">
            <Link href={YOL}>Filtreleri temizle</Link>
          </Button>
        )}
      </div>
    </Form>
  );
}
