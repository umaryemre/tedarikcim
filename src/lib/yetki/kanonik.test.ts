import { describe, expect, it } from "vitest";
import { kanonikAdres } from "./kanonik";

const SITE = "https://tedarikcim.example";
const istek = (host: string | null, protokol: string | null = "https", yol = "/akis", sorgu = "?ara=canta") => ({
  yol,
  sorgu,
  host,
  protokol,
});

describe("kanonikAdres", () => {
  it("www adresini yolu ve sorguyu koruyarak çıplak alan adına yönlendirir", () => {
    expect(kanonikAdres(istek("www.tedarikcim.example"), SITE)?.href).toBe(
      "https://tedarikcim.example/akis?ara=canta",
    );
    expect(kanonikAdres(istek("WWW.Tedarikcim.Example", "http"), SITE)?.href).toBe(
      "https://tedarikcim.example/akis?ara=canta",
    );
  });

  it("site adresi www ile tanımlıysa çıplak alan adını www'ye yönlendirir", () => {
    expect(kanonikAdres(istek("tedarikcim.example"), "https://www.tedarikcim.example")?.href).toBe(
      "https://www.tedarikcim.example/akis?ara=canta",
    );
  });

  it("aynı alan adına http ile gelen isteği https'e yönlendirir", () => {
    expect(kanonikAdres(istek("tedarikcim.example", "http"), SITE)?.href).toBe(
      "https://tedarikcim.example/akis?ara=canta",
    );
    expect(kanonikAdres(istek("tedarikcim.example", "http,https"), SITE)).not.toBeNull();
  });

  it("doğru adresi, önizleme adresini ve yereli yönlendirmez", () => {
    expect(kanonikAdres(istek("tedarikcim.example"), SITE)).toBeNull();
    expect(kanonikAdres(istek("tedarikcim.example", null), SITE)).toBeNull();
    expect(kanonikAdres(istek("tedarikcim-git-faz.vercel.app"), SITE)).toBeNull();
    expect(kanonikAdres(istek("localhost:3000", "http"), undefined)).toBeNull();
    expect(kanonikAdres(istek("www.localhost:3000", "http"), "http://localhost:3000")).toBeNull();
    expect(kanonikAdres(istek(null), SITE)).toBeNull();
    expect(kanonikAdres(istek("www.tedarikcim.example"), "gecersiz")).toBeNull();
  });

  it("başka bir alana yönlendirme üretmez", () => {
    const hedef = kanonikAdres(istek("www.tedarikcim.example", "https", "//kotu.example/x", ""), SITE);
    expect(hedef?.origin).toBe("https://tedarikcim.example");
  });
});
