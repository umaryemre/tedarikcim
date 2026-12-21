import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ornekVeriUyarisiAcik } from "@/lib/site";
import { OrnekVeriUyarisi } from "./ornek-veri-uyarisi";

describe("OrnekVeriUyarisi", () => {
  it("açıkken verinin örnek olduğunu ve ödeme yapılmadığını söyler", () => {
    const html = renderToStaticMarkup(<OrnekVeriUyarisi acik />);
    expect(html).toContain('role="note"');
    expect(html).toContain("Tanıtım sürümü.");
    expect(html).toMatch(/örnek\s+veridir/);
    expect(html).toContain("ödeme yapılmaz");
  });

  it("kapalıyken hiçbir şey çizmez", () => {
    expect(renderToStaticMarkup(<OrnekVeriUyarisi acik={false} />)).toBe("");
  });

  it("yalnızca NEXT_PUBLIC_ORNEK_VERI=1 ile açılır", () => {
    expect(ornekVeriUyarisiAcik("1")).toBe(true);
    expect(ornekVeriUyarisiAcik(" 1 ")).toBe(true);
    expect(ornekVeriUyarisiAcik(undefined)).toBe(false);
    expect(ornekVeriUyarisiAcik("0")).toBe(false);
    expect(ornekVeriUyarisiAcik("evet")).toBe(false);
  });
});
