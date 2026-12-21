import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MetinAlani, SecenekGrubu } from "./alan";
import { BasvuruDurumuRozeti } from "./basvuru-durumu-rozeti";
import { DogrulanmisRozeti } from "./dogrulanmis-rozeti";

describe("rozetler", () => {
  it("renk dışında simge ve metin taşır", () => {
    for (const [oge, metin] of [
      [<DogrulanmisRozeti key="d" />, "Doğrulanmış"],
      [<BasvuruDurumuRozeti key="b" durum="reddedildi" />, "Reddedildi"],
    ] as const) {
      const html = renderToStaticMarkup(oge);
      expect(html).toContain("<svg");
      expect(html).toContain(metin);
    }
  });
});

describe("alan bileşenleri", () => {
  it("etiket ve yardım metni alana bağlıdır", () => {
    const html = renderToStaticMarkup(<MetinAlani ad="ilce" etiket="İlçe" yardim="Örnek: Nilüfer" istegeBagli />);
    const id = /for="([^"]+)"/.exec(html)![1];
    expect(html).toContain(`id="${id}"`);
    expect(html).toContain(`aria-describedby="${id}-yardim"`);
    expect(html).toContain("(isteğe bağlı)");
    expect(html).not.toContain("required");
  });

  it("seçenek grubu seçili değerleri işaretler", () => {
    const html = renderToStaticMarkup(
      <SecenekGrubu
        ad="roller"
        etiket="Rol"
        secenekler={[{ deger: "alici", etiket: "Alıcı" }, { deger: "uretici", etiket: "Üretici" }]}
        secili={["uretici"]}
      />,
    );
    expect(html.match(/checked=""/g)).toHaveLength(1);
    expect(html).toContain("<legend");
  });
});
