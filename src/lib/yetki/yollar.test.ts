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
    expect(yollar("alici")).toEqual(["/akis", "/stok", "/anlasmalar", "/mesajlar", "/profil"]);
    expect(yollar("uretici")).toEqual(["/akis", "/stok", "/tekliflerim", "/anlasmalar", "/mesajlar", "/dogrulama", "/profil"]);
    expect(yollar("toptanci")).toEqual(["/akis", "/stok", "/tekliflerim", "/anlasmalar", "/mesajlar", "/dogrulama", "/profil"]);
    expect(yollar("yonetici")).toEqual(["/akis", "/stok", "/yonetim/dogrulamalar", "/yonetim/itirazlar", "/profil"]);
  });

  it("birden fazla rolde öğeler yinelenmez", () => {
    expect(yollar("alici", "uretici", "toptanci")).toEqual(["/akis", "/stok", "/tekliflerim", "/anlasmalar", "/mesajlar", "/dogrulama", "/profil"]);
  });

  it("girişten sonra yönetici başvurulara, diğerleri akışa gider", () => {
    expect(baslangicYolu(["yonetici"])).toBe("/yonetim/dogrulamalar");
    expect(baslangicYolu(["alici"])).toBe("/akis");
  });
});
