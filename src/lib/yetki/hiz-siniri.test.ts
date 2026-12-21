import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hizSiniri } from "./hiz-siniri";

const taklit = vi.hoisted(() => ({ rpc: vi.fn(), basliklar: new Headers() }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => taklit.basliklar }));
vi.mock("@/lib/supabase/yonetim", () => ({ yonetimIstemcisi: () => ({ rpc: taklit.rpc }) }));

const anahtarlar = () => taklit.rpc.mock.calls.map(([, { p_anahtar }]) => p_anahtar as string);

beforeEach(() => {
  taklit.rpc.mockReset().mockResolvedValue({ data: 0, error: null });
  taklit.basliklar = new Headers({ "x-forwarded-for": "1.1.1.1", "x-real-ip": "2.2.2.2" });
});
afterEach(() => vi.unstubAllEnvs());

describe("hizSiniri", () => {
  it("istemcinin yazdığı adres başlığına güvenmez", async () => {
    vi.stubEnv("VERCEL", "");
    await hizSiniri("giris", "a@b.test");
    expect(anahtarlar()).toHaveLength(1);
    expect(anahtarlar()[0]).toMatch(/^giris:kisi:/);
  });

  it("barındırmada yalnızca hizmetin yazdığı başlığı sayar; X-Forwarded-For sayacı değiştirmez", async () => {
    vi.stubEnv("VERCEL", "1");
    await hizSiniri("giris", "a@b.test");
    taklit.basliklar.set("x-forwarded-for", "9.9.9.9");
    await hizSiniri("giris", "a@b.test");
    const [, ilk, , ikinci] = anahtarlar();
    expect(ilk).toMatch(/^giris:ip:/);
    expect(ikinci).toBe(ilk);
  });

  it("aşılınca en uzun bekleme süresini söyler; kişisel veri anahtarda açık yazmaz", async () => {
    vi.stubEnv("VERCEL", "1");
    taklit.rpc.mockResolvedValueOnce({ data: 60, error: null }).mockResolvedValueOnce({ data: 600, error: null });
    expect(await hizSiniri("giris", "a@b.test")).toEqual({
      tamam: false,
      hata: "Çok fazla deneme yapıldı. 10 dakika sonra yeniden deneyin.",
    });
    expect(anahtarlar().join()).not.toMatch(/a@b|2\.2\.2\.2/);
  });

  it("sayaç okunamazsa istek geçirilmez", async () => {
    taklit.rpc.mockResolvedValue({ data: null, error: { message: "yok" } });
    await expect(hizSiniri("mesaj", "k1")).rejects.toThrow("Hız sınırı denetlenemedi.");
  });
});
