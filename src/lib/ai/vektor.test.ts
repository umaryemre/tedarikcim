import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const modeliYukle = vi.hoisted(() => vi.fn());
const bekleyenleriIsle = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/lib/supabase/yonetim", () => ({ yonetimIstemcisi: () => ({}) }));
vi.mock("./vektor-modeli", async (asil) => ({ ...(await asil<object>()), modeliYukle, bekleyenleriIsle }));

const yukle = () => import("./vektor");
const gunluk = vi.spyOn(console, "error").mockImplementation(() => {});

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  modeliYukle.mockReset();
  bekleyenleriIsle.mockReset();
  gunluk.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("aramaVektoru", () => {
  it("metni aranan tarafın vektörüne çevirir; modeli bir kez yükler", async () => {
    const vektorlestir = vi.fn(async () => [[0.5, -1]]);
    modeliYukle.mockResolvedValue(vektorlestir);
    const { aramaVektoru } = await yukle();
    expect(await aramaVektoru("masa")).toBe("[0.5,-1]");
    await aramaVektoru("sandalye");
    expect(vektorlestir).toHaveBeenCalledWith(["masa"], "aranan");
    expect(modeliYukle).toHaveBeenCalledOnce();
  });

  it("servis kapalıysa modeli hiç yüklemez", async () => {
    vi.stubEnv("AI_VEKTOR", "kapali");
    const { aramaVektoru, vektorleriTamamla } = await yukle();
    expect(await aramaVektoru("masa")).toBeNull();
    await vektorleriTamamla();
    expect(modeliYukle).not.toHaveBeenCalled();
    expect(bekleyenleriIsle).not.toHaveBeenCalled();
  });

  it("model yüklenemezse null döner, bir dakika sonra yeniden dener; aranan metni günlüğe yazmaz", async () => {
    modeliYukle.mockRejectedValue(new Error("indirilemedi"));
    const { aramaVektoru } = await yukle();
    expect(await aramaVektoru("gizli ürün")).toBeNull();
    expect(await aramaVektoru("gizli ürün")).toBeNull();
    expect(modeliYukle).toHaveBeenCalledOnce();
    expect(JSON.stringify(gunluk.mock.calls)).not.toContain("gizli");
    await vi.advanceTimersByTimeAsync(60_000);
    await aramaVektoru("masa");
    expect(modeliYukle).toHaveBeenCalledTimes(2);
  });

  it("geciken model aramayı en çok 4 saniye bekletir", async () => {
    modeliYukle.mockReturnValue(new Promise(() => {}));
    const { aramaVektoru } = await yukle();
    const sonuc = aramaVektoru("masa");
    await vi.advanceTimersByTimeAsync(4_000);
    expect(await sonuc).toBeNull();
  });
});

describe("vektorleriTamamla", () => {
  it("aynı anda tek hesap çalışır ve hata fırlatmaz", async () => {
    let bitir!: (hata: Error) => void;
    bekleyenleriIsle.mockReturnValue(new Promise((_, red) => (bitir = red)));
    const { vektorleriTamamla } = await yukle();
    const ilk = vektorleriTamamla();
    expect(vektorleriTamamla()).toBe(ilk);
    bitir(new Error("bağlantı yok"));
    await expect(ilk).resolves.toBeUndefined();
    expect(bekleyenleriIsle).toHaveBeenCalledOnce();
  });
});
