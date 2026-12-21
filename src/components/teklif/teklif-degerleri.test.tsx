import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EnAzAdetUyarisi, kalipYaz, numuneYaz, ToplamMaliyet } from "./teklif-degerleri";

describe("teklif değerleri", () => {
  it("eksik bilgi ile sıfır tutarı ayırır", () => {
    expect(kalipYaz(null)).toBe("Belirtilmedi");
    expect(kalipYaz(0)).toBe("Yok");
    expect(kalipYaz(125000)).toBe("1.250,00\u00a0₺");
    expect(numuneYaz(false, null)).toBe("Yok");
    expect(numuneYaz(true, null)).toBe("Var, ücreti belirtilmedi");
    expect(numuneYaz(true, 0)).toBe("Var, ücretsiz");
  });

  it("toplama girmeyen tutarı toplamın altında yazar", () => {
    const html = renderToStaticMarkup(
      <ToplamMaliyet
        adet={100}
        teklif={{
          birim_fiyat_kurus: 1250,
          kalip_maliyeti_kurus: null,
          numune_ucreti_kurus: null,
          numune: false,
        }}
      />,
    );
    expect(html).toContain("1.250,00\u00a0₺");
    expect(html).toContain("kalıp maliyeti hariç");
  });

  it("en az adet talepten yüksekse uyarır", () => {
    expect(renderToStaticMarkup(<EnAzAdetUyarisi enAz={1000} adet={500} />)).toContain("500 isteniyor");
    expect(renderToStaticMarkup(<EnAzAdetUyarisi enAz={500} adet={500} />)).toBe("");
  });
});
