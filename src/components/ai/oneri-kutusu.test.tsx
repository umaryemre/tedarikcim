import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { KOTA_DOLDU } from "@/lib/ai/sema";
import { OneriKutusu } from "./oneri-kutusu";
import type { OneriDurumu } from "./use-oneri";

const ciz = (durum: OneriDurumu<string>, kalan: number | null = 5) =>
  renderToStaticMarkup(
    <OneriKutusu baslik="Parça önerisi" aciklama="" dugme="Öneri al" durum={durum} kalan={kalan} iste={() => {}} iptal={() => {}}>
      {(veri) => <p>{veri}</p>}
    </OneriKutusu>,
  );

describe("OneriKutusu", () => {
  it("beklerken iptal düğmesi ve canlı bölgede tamamlanan satırlar vardır", () => {
    const html = ciz({ ad: "bekliyor", satirlar: ["Ürün: Masa"] });
    expect(html).toContain("İptal");
    expect(html).toMatch(/aria-live="polite".*<li[^>]*>Ürün: Masa<\/li>/);
  });

  it("hazır sonuç öneri olarak etiketlenir, model metni düz metin basılır", () => {
    const html = ciz({ ad: "hazir", veri: "<img src=x onerror=alert(1)>" });
    expect(html).toMatch(/<svg[^>]*>.*<\/svg>Öneri<\/span>/);
    expect(html).not.toContain("<img");
  });

  it("kota dolunca düğme yerine açıklama gösterir", () => {
    const html = ciz({ ad: "bos" }, 0);
    expect(html).toContain(KOTA_DOLDU);
    expect(html).not.toContain("<button");
  });

  it("hiçbir düğme formu göndermez", () => {
    for (const durum of [{ ad: "bos" }, { ad: "bekliyor", satirlar: [] }] satisfies OneriDurumu<string>[]) {
      for (const dugme of ciz(durum).match(/<button[^>]*>/g)!) expect(dugme).toContain('type="button"');
    }
  });
});
