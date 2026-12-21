import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { FiyatTablosu } from "./fiyat-tablosu";

it("aralıkları, birimi ve fiyatları gösterir", () => {
  const html = renderToStaticMarkup(
    <FiyatTablosu
      birim="koli"
      kademeler={[
        { en_az_adet: 1000, birim_fiyat_kurus: 3999 },
        { en_az_adet: 100, birim_fiyat_kurus: 4250 },
      ]}
    />,
  );
  for (const metin of ["Miktar (koli)", "100 – 999", "42,50\u00a0₺", "1.000 ve üzeri", "39,99\u00a0₺"]) {
    expect(html).toContain(metin);
  }
});
