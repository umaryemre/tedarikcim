import { zamanYaz } from "@/lib/bicim";
import type { ListedekiKayit } from "@/lib/islem-kaydi/liste";
import { eylemMetni, kayitAyrintisi, kayitHedefi } from "@/lib/islem-kaydi/metin";
import { SatirBaglantisi, YonetimTablosu } from "./yonetim-tablosu";

function yapanAdi({ yapan_id, yapan }: ListedekiKayit): string {
  if (!yapan_id) return "Sistem";
  if (!yapan) return "Silinmiş hesap";
  return yapan.ad_soyad || "Ad yazılmamış";
}

/** İşlem kaydı satırları: ne, ne zaman, kim, hangi kayıt, neden. */
export function KayitTablosu({
  kayitlar,
  hedefGoster = true,
}: {
  kayitlar: readonly ListedekiKayit[];
  /** Tek kaydın geçmişinde ilgili kayıt yinelenmez. */
  hedefGoster?: boolean;
}) {
  return (
    <YonetimTablosu
      aciklama="İşlem kaydı"
      satirlar={kayitlar}
      sutunlar={[
        { ad: "İşlem", icerik: ({ eylem }) => eylemMetni(eylem) },
        { ad: "Zaman", icerik: ({ olusturulma }) => zamanYaz(olusturulma) },
        {
          ad: "Yapan",
          icerik: (kayit) =>
            kayit.yapan ? (
              <SatirBaglantisi yol={`/yonetim/kullanicilar/${kayit.yapan.id}`}>
                {yapanAdi(kayit)}
              </SatirBaglantisi>
            ) : (
              yapanAdi(kayit)
            ),
        },
        ...(hedefGoster
          ? [
              {
                ad: "İlgili kayıt",
                icerik: (kayit: ListedekiKayit) => {
                  const hedef = kayitHedefi(kayit);
                  return hedef ? <SatirBaglantisi yol={hedef.yol}>{hedef.ad}</SatirBaglantisi> : "Yok";
                },
              },
            ]
          : []),
        {
          ad: "Gerekçe",
          icerik: (kayit) => {
            const metin = [kayitAyrintisi(kayit), kayit.gerekce].filter(Boolean).join(": ");
            return <span className="whitespace-pre-line">{metin || "Yok"}</span>;
          },
        },
      ]}
    />
  );
}
