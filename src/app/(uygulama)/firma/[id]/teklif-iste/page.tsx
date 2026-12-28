import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CircleCheck, Lock } from "lucide-react";
import { TeklifIsteDugmesi } from "@/components/firma/firma-dugmeleri";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Rozet } from "@/components/ortak/rozet";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { Button } from "@/components/ui/button";
import { sayiYaz, tarihYaz } from "@/lib/bicim";
import { firmaGorebilir } from "@/lib/firma/kurallar";
import { firmaTalepTurleri, istenebilirTalepler } from "@/lib/firma/sorgular";
import { firmaProfiliOku } from "@/lib/puan/sorgular";
import { oturumIste, rolVarMi } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Teklif iste" };

type Ozellikler = PageProps<"/firma/[id]/teklif-iste">;

export default function TeklifIstemeSayfasi({ params, searchParams }: Ozellikler) {
  return (
    <Suspense fallback={<Yukleniyor satir={4} etiket="Talepleriniz yükleniyor…" />}>
      <Icerik params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Icerik({ params, searchParams }: Ozellikler) {
  const [{ id }, { sonuc }] = await Promise.all([params, searchParams]);
  const oturum = await oturumIste(`/firma/${id}/teklif-iste`);
  const firma = await firmaProfiliOku(id);
  if (!firma) notFound();
  const turler = await firmaTalepTurleri(id);
  if (turler.length === 0 || !rolVarMi(oturum, "alici")) {
    return (
      <BosDurum
        baslikEtiketi="h1"
        simge={Lock}
        baslik="Bu firmadan teklif isteyemezsiniz"
        aciklama="Firma şu anda teklif isteği almıyor ya da hesap türünüz alıcı değil."
        eylem={
          <Button asChild variant="outline">
            <Link href={`/firma/${id}`}>Firma sayfasına dön</Link>
          </Button>
        }
      />
    );
  }
  const talepler = await istenebilirTalepler({ kullaniciId: oturum.kullaniciId, firmaId: id, turler });
  const yeniTalep = `/gonderi/yeni?firma=${id}`;
  if (talepler.length === 0) redirect(yeniTalep);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <SayfaBasligi baslik="Teklif iste">
        {firma.ad} için açık taleplerinizden birini seçin ya da yeni talep açın. Firmaya bildirim
        gider.
      </SayfaBasligi>
      {sonuc === "gitmedi" && (
        <p role="alert" className="rounded-lg border border-warning bg-warning-zemin p-4">
          Talebiniz yayınlandı ama istek firmaya iletilemedi. Aşağıdan yeniden isteyin.
        </p>
      )}
      <Button asChild className="w-full sm:w-fit">
        <Link href={yeniTalep}>Yeni talep aç</Link>
      </Button>
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">Açık talepleriniz</h2>
        <ul className="flex flex-col gap-4">
          {talepler.map((talep) => (
            <li
              key={talep.id}
              className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <h3 className="font-semibold wrap-anywhere">
                  <Link
                    href={`/gonderi/${talep.id}`}
                    className="rounded-md outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {talep.baslik}
                  </Link>
                </h3>
                <p className="text-sm text-muted-foreground">
                  {sayiYaz(talep.adet)} adet · {tarihYaz(talep.olusturulma)}
                </p>
              </div>
              {talep.istendi ? (
                <Rozet simge={CircleCheck} className="shrink-0 bg-success-zemin text-success">
                  Teklif istendi
                </Rozet>
              ) : firmaGorebilir(talep.gorunurluk, firma.dogrulandi) ? (
                <div className="shrink-0">
                  <TeklifIsteDugmesi firmaId={id} gonderiId={talep.id} baslik={talep.baslik} />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground sm:max-w-60">
                  Firma doğrulanmamış; yalnızca doğrulanmış firmalara açık bu talebi göremez.
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
