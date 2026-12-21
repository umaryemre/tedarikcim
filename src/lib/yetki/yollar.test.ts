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
    expect(yollar("alici")).toEqual(["/akis", "/stok", "/uretici-bul", "/anlasmalar", "/mesajlar", "/profil"]);
    expect(yollar("uretici")).toEqual(["/akis", "/stok", "/uretici-bul", "/tekliflerim", "/anlasmalar", "/mesajlar", "/dogrulama", "/profil"]);
    expect(yollar("toptanci")).toEqual(["/akis", "/stok", "/uretici-bul", "/tekliflerim", "/anlasmalar", "/mesajlar", "/dogrulama", "/profil"]);
    expect(yollar("yonetici")).toEqual(["/akis", "/stok", "/uretici-bul", "/yonetim", "/profil"]);
  });

  it("birden fazla rolde öğeler yinelenmez", () => {
    expect(yollar("alici", "uretici", "toptanci")).toEqual(["/akis", "/stok", "/uretici-bul", "/tekliflerim", "/anlasmalar", "/mesajlar", "/dogrulama", "/profil"]);
  });

  it("girişten sonra yönetici panele, diğerleri akışa gider", () => {
    expect(baslangicYolu(["yonetici"])).toBe("/yonetim");
    expect(baslangicYolu(["alici"])).toBe("/akis");
  });
});
