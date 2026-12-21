import Link from "next/link";
import { Factory, ShieldCheck, ShoppingCart, Warehouse } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";

const roller = [
  {
    ad: "Alıcı",
    simge: ShoppingCart,
    aciklama:
      "Üretim ya da toptan alım talebi açar, gelen teklifleri yan yana karşılaştırır ve birini kabul eder.",
  },
  {
    ad: "Üretici",
    simge: Factory,
    aciklama:
      "Üretim taleplerine fiyat, en az adet ve teslim süresiyle teklif verir, siparişi adım adım yürütür.",
  },
  {
    ad: "Toptancı",
    simge: Warehouse,
    aciklama:
      "Stok kataloğunu tutar ve toptan alım taleplerine elindeki ürünlerle teklif verir.",
  },
];

const adimlar = [
  { baslik: "Talep açın", aciklama: "Ne, kaç adet, ne zamana lazım: ihtiyacınızı yazın." },
  { baslik: "Teklifleri karşılaştırın", aciklama: "Doğrulanmış üretici ve toptancıların fiyat, en az adet ve teslim sürelerini yan yana görün." },
  { baslik: "Siparişi izleyin", aciklama: "Kabul ettiğiniz teklif anlaşmaya dönüşür; kapora, numune, üretim ve teslim adım adım izlenir." },
];

export default function AnaSayfa() {
  return (
    <div className="flex flex-col gap-12">
      <section className="flex max-w-2xl flex-col gap-4">
        <h1 className="text-2xl font-semibold text-balance">
          Aradığınız ürünü üretene ya da toptan satana tek talepte ulaşın
        </h1>
        <p className="text-muted-foreground">
          Tedarikçim, alıcıyı Türkiye’deki üretici ve toptancılarla buluşturan bir B2B platformudur.
          Talebinizi yazarsınız, firmalar teklif verir, siz en uygununu seçersiniz.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild className="w-full sm:w-fit">
            <Link href="/kayit">Ücretsiz hesap açın</Link>
          </Button>
          <Button asChild variant="outline" className="w-full sm:w-fit">
            <Link href="/akis">Açık taleplere göz atın</Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="isleyis" className="flex flex-col gap-4">
        <h2 id="isleyis" className="text-lg font-semibold">
          Üç adımda nasıl çalışır?
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {adimlar.map(({ baslik, aciklama }, sira) => (
            <li key={baslik} className="flex gap-3 rounded-lg border p-4">
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground tabular-nums"
              >
                {sira + 1}
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-semibold">{baslik}</h3>
                <p className="text-muted-foreground">{aciklama}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="roller" className="flex flex-col gap-4">
        <h2 id="roller" className="text-lg font-semibold">
          Kimler için?
        </h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {roller.map(({ ad, simge: Simge, aciklama }) => (
            <li key={ad}>
              <Card className="h-full gap-2 shadow-none">
                <CardHeader className="flex items-center gap-2">
                  <Simge aria-hidden className="size-5 text-muted-foreground" />
                  <h3 className="font-semibold">{ad}</h3>
                </CardHeader>
                <CardContent className="text-muted-foreground">
                  {aciklama}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex max-w-2xl gap-3 rounded-lg border bg-muted p-4">
        <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
        <p>
          <strong className="font-semibold">Platform para tutmaz.</strong> Kapora doğrudan satıcıya
          gönderilir; burada yalnızca kaydı ve dekontu saklanır. Firmalar vergi levhasıyla
          doğrulanır, anlaşmazlıkta itiraz açabilirsiniz.
        </p>
      </div>
    </div>
  );
}
