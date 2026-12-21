import { describe, expect, it } from "vitest";
import { ACIK_SAYFALAR, GIZLI_YOLLAR, siteAdresi } from "./site";
import { KORUNAN_YOLLAR } from "./yetki/yollar";

describe("siteAdresi", () => {
  it("sırayla NEXT_PUBLIC_SITE_URL, Vercel üretim adresi, yerel adres", () => {
    expect(siteAdresi({ NEXT_PUBLIC_SITE_URL: "https://ornek.com/yol?x=1" }).href).toBe("https://ornek.com/");
    expect(siteAdresi({ VERCEL_PROJECT_PRODUCTION_URL: "tedarikcim.vercel.app" }).href).toBe(
      "https://tedarikcim.vercel.app/",
    );
    expect(siteAdresi({}).href).toBe("http://localhost:3000/");
  });

  it("geçersiz değeri atlar", () => {
    expect(siteAdresi({ NEXT_PUBLIC_SITE_URL: "ornek" }).href).toBe("http://localhost:3000/");
    expect(siteAdresi({ NEXT_PUBLIC_SITE_URL: "javascript:alert(1)" }).href).toBe("http://localhost:3000/");
  });
});

describe("site haritası ve robots", () => {
  it("oturum isteyen sayfa site haritasında yoktur ve robots'ta kapalıdır", () => {
    for (const yol of KORUNAN_YOLLAR) {
      expect(ACIK_SAYFALAR.some((s) => s.yol.startsWith(yol)), yol).toBe(false);
      expect(GIZLI_YOLLAR.some((g) => yol.startsWith(g)), yol).toBe(true);
    }
  });
});
