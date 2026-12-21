import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { adimlar, type AnlasmaDurumu } from "@/lib/anlasma/kurallar";
import { ANLASMA_DURUMU_ETIKETI } from "@/lib/etiketler";
import { AdimCubugu } from "./adim-cubugu";
import { AnlasmaDurumuRozeti } from "./rozetler";

describe("adım çubuğu", () => {
  it("şimdiki adımı işaretler ve hali simgeyle birlikte metinle yazar", () => {
    const html = renderToStaticMarkup(
      <AdimCubugu
        adimlar={adimlar({ durum: "anlasildi", numune: true })}
        tur="uretim_talebi"
        kimde="sıra sizde"
      />,
    );
    expect(html.match(/<li/g)).toHaveLength(8);
    expect(html.match(/<svg/g)).toHaveLength(8);
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toContain("Şimdi, sıra sizde");
    expect(html.match(/Tamamlandı/g)).toHaveLength(1);
    expect(html.match(/Sonra/g)).toHaveLength(6);
  });

  it("toptan alımda üretim yerine hazırlık yazar", () => {
    const html = renderToStaticMarkup(
      <AdimCubugu adimlar={adimlar({ durum: "uretimde", numune: false })} tur="toptan_alim" />,
    );
    expect(html).toContain("Hazırlığa başlama");
    expect(html).not.toContain("Üretime");
  });
});

describe("itirazdaki sipariş", () => {
  const cubuk = (durum: AnlasmaDurumu, itirazda: boolean) =>
    renderToStaticMarkup(
      <AdimCubugu
        adimlar={adimlar({ durum, numune: false, durulan: "uretimde" })}
        tur="uretim_talebi"
        itirazda={itirazda}
      />,
    );

  it("durduğu adım simge ve metinle bir kez işaretlenir; iptalden ayrılır", () => {
    expect(cubuk("itirazda", true).match(/İtirazda: sipariş durdu/g)).toHaveLength(1);
    expect(cubuk("iptal", false)).not.toContain("İtirazda");
    expect(cubuk("iptal", false)).toContain("Durdu");
  });
});

it("her durum rozeti simge ve metin taşır", () => {
  for (const durum of Object.keys(ANLASMA_DURUMU_ETIKETI) as AnlasmaDurumu[]) {
    const html = renderToStaticMarkup(<AnlasmaDurumuRozeti durum={durum} />);
    expect(html).toContain("<svg");
    expect(html).toContain(ANLASMA_DURUMU_ETIKETI[durum]);
  }
});
