import { describe, expect, it } from "vitest";
import { alanHatalari } from "@/lib/form/sonuc";
import { kararDurumu, kararVerebilirMi, yanitlayabilirMi } from "./kurallar";
import { itirazSemasi, kararSemasi, yanitSemasi } from "./sema";

const id = "3f0c2a4e-0000-4000-8000-000000000001";
const surum = "2026-12-21T10:00:00.123456+00:00";
const metin = "Yeterince uzun bir açıklama.";

describe("itiraz kuralları", () => {
  it("yalnızca karşı taraf, yalnızca açık itirazı yanıtlar", () => {
    expect(yanitlayabilirMi({ acan_id: "a", durum: "acik" }, "b")).toBe(true);
    expect(yanitlayabilirMi({ acan_id: "a", durum: "acik" }, "a")).toBe(false);
    expect(yanitlayabilirMi({ acan_id: "a", durum: "yanitlandi" }, "b")).toBe(false);
    expect(yanitlayabilirMi({ acan_id: "a", durum: "karara_baglandi" }, "b")).toBe(false);
  });

  it("yönetici tarafı olduğu ya da karara bağlanmış itiraza karar veremez", () => {
    const taraflar = { alici_id: "a", saglayici_id: "b" };
    expect(kararVerebilirMi({ durum: "acik" }, taraflar, "y")).toBe(true);
    expect(kararVerebilirMi({ durum: "yanitlandi" }, taraflar, "y")).toBe(true);
    expect(kararVerebilirMi({ durum: "karara_baglandi" }, taraflar, "y")).toBe(false);
    expect(kararVerebilirMi({ durum: "acik" }, taraflar, "a")).toBe(false);
    expect(kararVerebilirMi({ durum: "acik" }, taraflar, "b")).toBe(false);
  });

  it("sürdür kararı önceki adıma döner, diğerleri siparişi bitirir", () => {
    expect(kararDurumu("surdur", "numune_gonderildi")).toBe("numune_gonderildi");
    expect(kararDurumu("iptal", "uretimde")).toBe("iptal");
    expect(kararDurumu("tamamlandi", "uretimde")).toBe("tamamlandi");
  });
});

describe("itiraz şemaları", () => {
  const hata = (sonuc: ReturnType<typeof itirazSemasi.safeParse>) =>
    sonuc.success ? null : alanHatalari(sonuc.error);
  const itiraz = (ek: Record<string, unknown> = {}) =>
    itirazSemasi.safeParse({ anlasma_id: id, surum, neden: "kalite", aciklama: metin, ...ek });

  it("nedeni ve açıklamayı ister", () => {
    expect(hata(itiraz())).toBeNull();
    expect(hata(itiraz({ neden: "" }))?.neden).toMatch(/nedenini seçin/);
    expect(hata(itiraz({ aciklama: "  kısa " }))?.aciklama).toMatch(/En az 10/);
    expect(hata(itiraz({ aciklama: "a".repeat(1001) }))?.aciklama).toMatch(/En fazla 1000/);
  });

  it("ek isteğe bağlıdır; tür ve boyutu denetlenir", () => {
    expect(itiraz({ ek: new File([], "") }).data?.ek).toBeNull();
    const dosya = new File(["%PDF-1.4"], "a.pdf", { type: "application/pdf" });
    expect(itiraz({ ek: dosya }).data?.ek).toBe(dosya);
    expect(hata(itiraz({ ek: new File(["a"], "a.txt", { type: "text/plain" }) }))?.ek).toMatch(/PDF/);
    const buyuk = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "a.pdf", { type: "application/pdf" });
    expect(hata(itiraz({ ek: buyuk }))?.ek).toMatch(/5 MB/);
  });

  it("yanıt ve karar gerekçesiz geçmez", () => {
    expect(alanHatalari(yanitSemasi.safeParse({ itiraz_id: id, yanit: "" }).error!).yanit).toMatch(/En az 10/);
    const karar = kararSemasi.safeParse({ itiraz_id: id, sonuc: "iade", gerekce: "" });
    expect(alanHatalari(karar.error!)).toMatchObject({
      sonuc: "Bir karar seçin.",
      gerekce: expect.stringMatching(/En az 10/),
    });
  });
});
