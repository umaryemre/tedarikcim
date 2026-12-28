import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({ Archivo: () => ({ variable: "archivo" }) }));
vi.mock("./globals.css", () => ({}));

const { default: Hata } = await import("./error");
const { default: GenelHata } = await import("./global-error");
const { default: SayfaBulunamadi } = await import("./not-found");

// Sunucu ayrıntısı içeren bir hata: hiçbir parçası ekrana çıkmamalı.
const hata = Object.assign(new Error("relation \"profiller\" does not exist at db.internal:5432"), {
  digest: "123456",
  stack: "Error: at /var/task/.next/server/app/page.js:1:1",
});

function denetle(html: string) {
  expect(html).not.toMatch(/profiller|db\.internal|5432|123456|\/var\/task|stack|Error/);
  expect(html).toContain("Yeniden dene");
  expect(html).toMatch(/href="\/"[^>]*>Ana sayfaya dön/);
}

describe("hata sayfaları", () => {
  it("sayfa hatası teknik ayrıntı göstermez, yeniden deneme ve ana sayfa yolu sunar", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToStaticMarkup(<Hata error={hata} retry={() => {}} />);
    expect(html).toContain("<h1");
    expect(html).toContain("Bu sayfa yüklenemedi");
    denetle(html);
  });

  it("kök düzen hatası kendi Türkçe belgesini çizer", () => {
    const html = renderToStaticMarkup(<GenelHata error={hata} retry={() => {}} />);
    expect(html).toContain('<html lang="tr"');
    expect(html).toContain("<title>Bir sorun oluştu | Tedarikçim</title>");
    expect(html.match(/<h1/g)).toHaveLength(1);
    denetle(html);
  });

  it("bulunamayan sayfa ana sayfaya döndürür", () => {
    const html = renderToStaticMarkup(<SayfaBulunamadi />);
    expect(html).toContain("Sayfa bulunamadı");
    expect(html).toMatch(/href="\/"[^>]*>Ana sayfaya dön/);
  });
});
