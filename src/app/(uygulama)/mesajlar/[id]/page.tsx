import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Sohbet } from "@/components/mesaj/sohbet";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { Button } from "@/components/ui/button";
import { sohbetOku } from "@/lib/mesaj/sorgular";
import { oturumIste } from "@/lib/yetki/oturum";

export const metadata: Metadata = { title: "Sohbet" };

// Telefonda klavye açılınca sayfa kısalır; alta yapışan yazma alanı görünür kalır.
export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export default function SohbetSayfasi({ params }: PageProps<"/mesajlar/[id]">) {
  return (
    <Suspense fallback={<Yukleniyor satir={6} etiket="Sohbet yükleniyor…" />}>
      <Icerik params={params} />
    </Suspense>
  );
}

async function Icerik({ params }: Pick<PageProps<"/mesajlar/[id]">, "params">) {
  const { id } = await params;
  const { kullaniciId } = await oturumIste(`/mesajlar/${id}`);
  const veri = await sohbetOku(id, kullaniciId);
  if (!veri) notFound();

  const { sohbet, ben, sayfa } = veri;
  const karsiAd =
    (ben === "alici" ? sohbet.saglayici_ad : sohbet.alici_ad) ||
    (ben === "alici" ? "Firma" : "Alıcı");
  const konu = sohbet.parca_ad ? `${sohbet.baslik} · ${sohbet.parca_ad}` : sohbet.baslik;
  const kayit = sohbet.anlasma_id
    ? { yol: `/anlasmalar/${sohbet.anlasma_id}`, ad: "Siparişi aç" }
    : sohbet.firma_id
      ? ben === "alici" && { yol: `/firma/${sohbet.firma_id}`, ad: "Firma sayfası" }
      : sohbet.teklif &&
      (ben === "alici"
        ? { yol: `/gonderi/${sohbet.teklif.gonderi_id}/teklifler`, ad: "Teklifleri aç" }
        : { yol: `/gonderi/${sohbet.teklif.gonderi_id}`, ad: "İlanı aç" });

  return (
    <div className="flex flex-col gap-6">
      <SayfaBasligi baslik={karsiAd}>{konu}</SayfaBasligi>
      <div className="flex flex-wrap gap-2">
        {kayit && (
          <Button asChild variant="outline">
            <Link href={kayit.yol}>{kayit.ad}</Link>
          </Button>
        )}
        <Button asChild variant="ghost">
          <Link href="/mesajlar">Bütün mesajlar</Link>
        </Button>
      </div>
      <Sohbet
        key={sohbet.id}
        sohbetId={sohbet.id}
        kullaniciId={kullaniciId}
        karsiAd={karsiAd}
        gizlemeNotu={
          sohbet.anlasma_id
            ? undefined
            : sohbet.firma_id
              ? "Burada telefon ve IBAN gizlenir. Anlaşma yapılınca siparişin sohbetinde paylaşabilirsiniz."
              : "Anlaşma yapılana kadar telefon ve IBAN gizlenir."
        }
        ilkSayfa={sayfa}
      />
    </div>
  );
}
