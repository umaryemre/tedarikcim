import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BosDurum } from "./bos-durum";
import { HataDurumu } from "./hata-durumu";
import { Yukleniyor } from "./yukleniyor";

describe("BosDurum", () => {
  it("başlığı, açıklamayı ve eylemi gösterir", () => {
    const html = renderToStaticMarkup(
      <BosDurum
        baslik="Henüz teklif gelmedi"
        aciklama="Teklif geldiğinde bildirim alırsınız."
        eylem={<button>Talep aç</button>}
      />,
    );

    expect(html).toContain(">Henüz teklif gelmedi</h2>");
    expect(html).toContain("Teklif geldiğinde bildirim alırsınız.");
    expect(html).toContain('<button>Talep aç</button>');
  });

  it("sayfanın tek içeriğiyse başlığı h1 olur", () => {
    const html = renderToStaticMarkup(
      <BosDurum baslikEtiketi="h1" baslik="Sayfa bulunamadı" aciklama="Yok." />,
    );

    expect(html).toContain(">Sayfa bulunamadı</h1>");
  });
});

describe("HataDurumu", () => {
  it("varsayılan metinde ne olduğunu ve ne yapılacağını Türkçe yazar", () => {
    const html = renderToStaticMarkup(<HataDurumu />);

    expect(html).toContain('role="alert"');
    expect(html).toContain("Bu bölüm yüklenemedi");
    expect(html).toContain("yeniden deneyin");
  });

  it("düğmeyi yalnızca yeniden deneme işlevi verilince gösterir", () => {
    expect(renderToStaticMarkup(<HataDurumu />)).not.toContain("<button");
    expect(
      renderToStaticMarkup(<HataDurumu yenidenDene={() => {}} />),
    ).toContain("Yeniden dene</button>");
  });
});

describe("Yukleniyor", () => {
  it("istenen sayıda iskelet satırı ve ekran okuyucu metni üretir", () => {
    const html = renderToStaticMarkup(<Yukleniyor satir={4} />);

    expect(html.match(/data-slot="skeleton"/g)).toHaveLength(4);
    expect(html).toContain('role="status"');
    expect(html).toContain("Yükleniyor…");
  });
});
