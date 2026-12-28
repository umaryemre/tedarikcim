import type { Metadata } from "next";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import kaynaklar from "@/gorseller/kaynaklar.json";

export const metadata: Metadata = {
  title: "Görsel kaynakları",
  description: "Sitedeki örnek fotoğrafların sahipleri, kaynakları ve lisansları.",
};

const BAGLANTI =
  "rounded-sm text-primary underline underline-offset-4 outline-none wrap-anywhere focus-visible:ring-2 focus-visible:ring-ring";

/** Fotoğraf atıfları; CC BY ve CC BY-SA lisansları atfın sitede görünmesini ister. */
export default function GorselKaynaklari() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <SayfaBasligi baslik="Görsel kaynakları">
        Tanıtım sayfasındaki ve örnek ilanlardaki fotoğraflar Wikimedia Commons’tan alındı. Hepsi
        kırpıldı ve yeniden boyutlandırıldı, bazılarında marka etiketi bulanıklaştırıldı. CC BY-SA lisanslı
        olanların bu halleri de aynı lisansla paylaşılır.
      </SayfaBasligi>
      <ul className="flex flex-col divide-y rounded-xl border bg-card px-5">
        {kaynaklar.map(({ dosya, konu, eser, sahip, lisans, lisansAdresi, sayfa }) => (
          <li key={dosya} className="flex flex-col gap-1 py-4">
            <h2 className="font-semibold">{konu}</h2>
            <p className="text-sm text-muted-foreground wrap-anywhere">
              <a href={sayfa} rel="noreferrer" className={BAGLANTI}>
                {eser}
              </a>
              , {sahip},{" "}
              {lisansAdresi ? (
                <a href={lisansAdresi} rel="noreferrer license" className={BAGLANTI}>
                  {lisans}
                </a>
              ) : (
                lisans
              )}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
