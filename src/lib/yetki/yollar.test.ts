import { describe, expect, it } from "vitest";
import { baslangicYolu, guvenliYol, menuOgeleri } from "./yollar";

describe("guvenliYol", () => {
  it("site içi yolu korur", () => {
    expect(guvenliYol("/dogrulama?a=1", "/profil")).toBe("/dogrulama?a=1");
  });

  it.each([
    "https://kotu.example",
    "//kotu.example",
    "/\\kotu.example",
    "/\t/kotu.example",
    "/.//kotu.example",
    "javascript:alert(1)",
    "profil",
    "",
    undefined,
    ["/profil"],
  ])("dış ya da bozuk adresi varsayılana çevirir: %j", (yol) => {
    expect(guvenliYol(yol, "/profil")).toBe("/profil");
  });
});

describe("role göre menü", () => {
  const yollar = (...roller: Parameters<typeof menuOgeleri>[0]) => menuOgeleri(roller).map(({ yol }) => yol);

  it("her rol kendi menüsünü görür", () => {
    expect(yollar("alici")).toEqual(["/profil"]);
    expect(yollar("uretici")).toEqual(["/dogrulama", "/profil"]);
    expect(yollar("toptanci")).toEqual(["/dogrulama", "/profil"]);
    expect(yollar("yonetici")).toEqual(["/yonetim/dogrulamalar", "/profil"]);
  });

  it("birden fazla rolde öğeler yinelenmez", () => {
    expect(yollar("alici", "uretici", "toptanci")).toEqual(["/dogrulama", "/profil"]);
  });

  it("yönetici girişten sonra başvurulara gider", () => {
    expect(baslangicYolu(["yonetici"])).toBe("/yonetim/dogrulamalar");
    expect(baslangicYolu(["alici"])).toBe("/profil");
  });
});
