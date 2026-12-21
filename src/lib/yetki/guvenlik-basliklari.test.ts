import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";
import { guvenlikBasliklari } from "./guvenlik-basliklari";

const oku = (supabase?: string, gelistirme = false) =>
  Object.fromEntries(guvenlikBasliklari({ supabase, gelistirme }).map(({ key, value }) => [key, value]));

describe("güvenlik başlıkları", () => {
  it("çerçeveyi, eklentiyi ve yabancı kaynağı engeller; Supabase'e izin verir", () => {
    const csp = oku("https://proje.supabase.co/")["Content-Security-Policy"];
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("connect-src 'self' https://proje.supabase.co wss://proje.supabase.co;");
    expect(csp).not.toMatch(/\*|unsafe-eval| ws:/);
  });

  it("eval yalnızca geliştirmede açıktır; Supabase ayarı yoksa da kural geçerlidir", () => {
    expect(oku(undefined, true)["Content-Security-Policy"]).toContain("'unsafe-eval'");
    expect(oku()["Content-Security-Policy"]).toContain("connect-src 'self';");
  });

  it("bütün adreslere uygulanır ve sunucu sürümü gizlenir", async () => {
    const [kural] = await nextConfig.headers!();
    expect(kural.source).toBe("/:path*");
    const adlar = kural.headers.map(({ key }) => key);
    expect(adlar).toEqual(
      expect.arrayContaining(["Content-Security-Policy", "Strict-Transport-Security", "X-Content-Type-Options"]),
    );
    expect(nextConfig.poweredByHeader).toBe(false);
  });
});
