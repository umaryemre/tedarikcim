import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const talepOnerileri = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ai/eslestirme", () => ({ talepOnerileri }));

import { TalepOnerileri } from "./talep-onerileri";

const FIRMA = {
  id: "f1", ad: "Demir Metal", sehir: "Bursa", dogrulandi: true, puan_ortalamasi: 0,
  puan_sayisi: 0, tamamlanan_is_sayisi: 3, neden: "Tanıtımında “kaynak yapıyoruz” yazıyor.", urunId: null,
};
const parca = (id: string, ad: string) => ({ id, ad, aciklama: null, adet: 1 });
const GONDERI = {
  id: "g1", tur: "uretim_talebi" as const, parcalar: [parca("p1", "İskelet"), parca("p2", "Motor")],
};
const ciz = async (gonderi: Parameters<typeof TalepOnerileri>[0]["gonderi"] = GONDERI) =>
  renderToStaticMarkup(await TalepOnerileri({ gonderi }));

beforeEach(() => {
  talepOnerileri.mockReset();
});

describe("TalepOnerileri", () => {
  it("her parçayı açılır bölümde, öneri etiketi ve nedeniyle gösterir", async () => {
    talepOnerileri.mockResolvedValue([
      { parcaId: "p1", hazir: true, firmalar: [FIRMA] },
      { parcaId: "p2", hazir: true, firmalar: [] },
    ]);
    const html = await ciz();
    expect(html.match(/<details/g)).toHaveLength(2);
    expect(html).toContain("Öneri</span>");
    expect(html).toContain("Neden önerildi:</span> Tanıtımında “kaynak yapıyoruz” yazıyor.");
    expect(html).toContain('href="/firma/f1"');
    // Uygun firma yoksa bu açıkça söylenir.
    expect(html).toContain("“Motor” parçasına uygun firma sistemde bulunamadı.");
  });

  it("vektör hazır değilken firma yok demez, beklendiğini söyler", async () => {
    talepOnerileri.mockResolvedValue([{ parcaId: null, hazir: false, acik: true, firmalar: [] }]);
    const html = await ciz({ ...GONDERI, parcalar: [] });
    expect(html).toContain("Benzerlik henüz hesaplanmadı");
    expect(html).not.toContain("bulunamadı");
  });

  it("benzerlik araması kapalıyken beklemeyi önermez", async () => {
    talepOnerileri.mockResolvedValue([{ parcaId: null, hazir: false, acik: false, firmalar: [] }]);
    const html = await ciz({ ...GONDERI, parcalar: [] });
    expect(html).toContain("Yalnızca talebinizdeki sözcükleri");
    expect(html).not.toContain("yenileyin");
  });

  it("öneriler okunamazsa ilan sayfası bozulmaz", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    talepOnerileri.mockRejectedValue(new Error("bağlantı"));
    expect(await ciz()).toContain("Öneriler şu anda yüklenemedi");
  });
});
