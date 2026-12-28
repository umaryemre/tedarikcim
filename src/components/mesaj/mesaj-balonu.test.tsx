import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MesajBalonu } from "./mesaj-balonu";

const ZAMAN = "2026-12-21T10:00:00+00:00";

describe("MesajBalonu", () => {
  it("gönderen adını yazar; kendi mesajı hiza ve renkle ayrışır", () => {
    const benim = renderToStaticMarkup(
      <MesajBalonu benim gonderen="Siz" icerik="Merhaba" zaman={ZAMAN} />,
    );
    const karsi = renderToStaticMarkup(
      <MesajBalonu benim={false} gonderen="Usta A.Ş." icerik="Merhaba" zaman={ZAMAN} />,
    );
    expect(benim).toContain("justify-end");
    expect(benim).toContain("bg-primary-zemin");
    expect(karsi).toContain("justify-start");
    expect(karsi).not.toContain("bg-primary-zemin");
    expect(karsi).toContain("Usta A.Ş.");
  });

  it("gizlenen numaranın nedenini açıklar", () => {
    const not = "anlaşma yapılana kadar gizlenir";
    const cizdir = (icerik: string) =>
      renderToStaticMarkup(<MesajBalonu benim gonderen="Siz" icerik={icerik} zaman={ZAMAN} />);
    expect(cizdir("Beni [gizlendi] arayın")).toContain(not);
    expect(cizdir("500 adet")).not.toContain(not);
  });

  it("mesajı düz metin olarak basar", () => {
    const html = renderToStaticMarkup(
      <MesajBalonu benim={false} gonderen="A" icerik="<img src=x onerror=alert(1)>" zaman={ZAMAN} />,
    );
    expect(html).not.toContain("<img");
  });
});
