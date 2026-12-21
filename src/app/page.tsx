import Link from "next/link";
import { Factory, Info, ShoppingCart, Warehouse } from "lucide-react";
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
  "Alıcı ihtiyacını yazar ve talep açar.",
  "Üreticiler ve toptancılar teklif verir.",
  "Alıcı teklifleri karşılaştırır, kabul ettiği teklif anlaşmaya dönüşür.",
  "Sipariş kapora, numune, üretim ve teslim adımlarından geçerek izlenir.",
];

export default function AnaSayfa() {
  return (
    <div className="flex flex-col gap-12">
      <section className="flex max-w-2xl flex-col gap-4">
        <h1 className="text-2xl font-semibold text-balance">
          Alıcıyı üretici ve toptancıyla buluşturan platform
        </h1>
        <p>
          Tedarikçim; talep açma, teklif karşılaştırma ve sipariş takibini tek
          yerde toplamak için geliştiriliyor.
        </p>
        <div className="flex gap-3 rounded-lg border bg-muted p-4">
          <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
          <p>
            <strong className="font-semibold">Platform geliştirme aşamasında.</strong>{" "}
            Şu an hesap açabilir, firma bilgilerinizi ekleyebilir ve doğrulama
            başvurusu yapabilir, ilan açıp akışta görebilirsiniz. Teklif ve
            sipariş adımları henüz açılmadı.
          </p>
        </div>
        <Button asChild className="w-full sm:w-fit">
          <Link href="/akis">İlanlara göz at</Link>
        </Button>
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

      <section aria-labelledby="isleyis" className="flex max-w-2xl flex-col gap-4">
        <h2 id="isleyis" className="text-lg font-semibold">
          Nasıl çalışacak?
        </h2>
        <ol className="flex list-decimal flex-col gap-2 pl-6 marker:text-muted-foreground">
          {adimlar.map((adim) => (
            <li key={adim} className="pl-1">
              {adim}
            </li>
          ))}
        </ol>
        <p className="text-muted-foreground">
          Platform para tutmaz. Kapora doğrudan satıcıya gönderilir; burada
          yalnızca kaydı ve dekontu saklanır.
        </p>
      </section>
    </div>
  );
}
