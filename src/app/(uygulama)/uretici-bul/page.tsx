import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Info, SearchX } from "lucide-react";
import { AramaDugmesi } from "@/components/ai/arama-dugmesi";
import { FirmaOnerileri } from "@/components/ai/firma-onerileri";
import { GonderiListesiIskeleti } from "@/components/gonderi/gonderi-karti";
import { BosDurum } from "@/components/ortak/bos-durum";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { firmaAra } from "@/lib/ai/eslestirme";
import { EN_UZUN_TARIF, tarifSemasi, ureticiBulAdresi, URETICI_BUL } from "@/lib/ai/firma-arama";
import { acilabilirTurler } from "@/lib/gonderi/kurallar";
import { oturumIste, type Oturum } from "@/lib/yetki/oturum";

export const metadata: Metadata = {
  title: "Üretici bul",
  description: "Bir ürünü üreten ya da benzerini satan firmaları arayın.",
};

type Ozellikler = PageProps<"/uretici-bul">;

export default function UreticiBulSayfasi({ searchParams }: Ozellikler) {
  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik="Üretici bul">
        Aradığınız ürünü kendi sözcüklerinizle anlatın; onu üreten ya da benzerini satan firmaları
        gösterelim.
      </SayfaBasligi>
      <Suspense fallback={<Yukleniyor satir={2} etiket="Arama yükleniyor…" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Icerik({ searchParams }: Pick<Ozellikler, "searchParams">) {
  const { ara } = await searchParams;
  const oturum = await oturumIste(typeof ara === "string" ? ureticiBulAdresi(ara) : URETICI_BUL);
  const tarif = ara === undefined ? null : tarifSemasi.safeParse(ara);
  const hata = tarif?.error?.issues[0].message;

  return (
    <>
      <Form
        action={URETICI_BUL}
        role="search"
        aria-label="Üretici ve toptancı ara"
        className="flex flex-col gap-2 rounded-lg border bg-card p-4"
      >
        <Label htmlFor="ara">Bunu üreten ya da benzerini satan var mı?</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            key={String(ara)}
            id="ara"
            name="ara"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            required
            minLength={3}
            maxLength={EN_UZUN_TARIF}
            placeholder="Örnek: kafemiz için ahşap masa"
            defaultValue={typeof ara === "string" ? ara : ""}
            aria-invalid={Boolean(hata)}
            aria-describedby={hata ? "ara-hata" : undefined}
          />
          <AramaDugmesi />
        </div>
        {hata && (
          <p id="ara-hata" role="alert" className="text-sm text-destructive">
            {hata}
          </p>
        )}
      </Form>
      {tarif?.success && (
        <Suspense key={tarif.data} fallback={<GonderiListesiIskeleti kart={4} etiket="Firmalar aranıyor…" />}>
          <Sonuclar oturum={oturum} tarif={tarif.data} />
        </Suspense>
      )}
    </>
  );
}

async function Sonuclar({ oturum, tarif }: { oturum: Oturum; tarif: string }) {
  const { firmalar, benzerlik, acik, bekle } = await firmaAra(oturum, tarif);
  const talepAcar = acilabilirTurler(oturum.roller).includes("uretim_talebi");
  return (
    <section aria-label="Arama sonuçları" className="flex flex-col gap-4">
      {!benzerlik && (
        <p className="flex gap-2 rounded-lg border bg-muted p-4">
          <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-warning" />
          {acik
            ? `${bekle ?? "Benzerlik araması şu anda yanıt vermiyor; biraz sonra yeniden arayabilirsiniz."} Şimdilik yalnızca yazdığınız sözcükleri kullanan firmalar gösteriliyor.`
            : "Sonuçlar yazdığınız sözcüklere göre listelenir. Az sonuç çıkarsa daha genel bir sözcük deneyin."}
        </p>
      )}
      <p role="status" className="text-sm text-muted-foreground empty:sr-only">
        {firmalar.length > 0 && `En uygun ${firmalar.length} firma, en yakını önce.`}
      </p>
      {firmalar.length > 0 ? (
        <FirmaOnerileri firmalar={firmalar} />
      ) : (
        <BosDurum
          simge={SearchX}
          baslik="Sistemde buna uygun firma bulunamadı"
          aciklama={
            talepAcar
              ? "Ürünü başka sözcüklerle anlatmayı deneyin ya da talep açın; yeni katılan firmalar talebinizi görebilir."
              : "Ürünü başka sözcüklerle ya da daha genel anlatmayı deneyin."
          }
          eylem={
            talepAcar && (
              <Button asChild variant="outline">
                <Link href="/gonderi/yeni">Talep aç</Link>
              </Button>
            )
          }
        />
      )}
    </section>
  );
}
