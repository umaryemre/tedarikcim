import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const vektorlestir = vi.hoisted(() => vi.fn());
const bekleyenleriIsle = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/lib/supabase/yonetim", () => ({ yonetimIstemcisi: () => ({}) }));
vi.mock("./vektor-modeli", async (asil) => ({
  ...(await asil<object>()),
  veniceVektorlestirici: () => vektorlestir,
  bekleyenleriIsle,
}));

const yukle = () => import("./vektor");
const gunluk = vi.spyOn(console, "error").mockImplementation(() => {});

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.stubEnv("VENICE_API_KEY", "deneme");
  vi.stubEnv("AI_VEKTOR", "");
  vektorlestir.mockReset();
  bekleyenleriIsle.mockReset();
  gunluk.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("aramaVektoru", () => {
  it("metni aranan tarafın vektörüne çevirir", async () => {
    vektorlestir.mockResolvedValue([[0.5, -1]]);
    const { aramaVektoru } = await yukle();
    expect(await aramaVektoru("masa")).toBe("[0.5,-1]");
    expect(vektorlestir).toHaveBeenCalledWith(["masa"], "aranan");
  });

  it.each([
    ["anahtar yoksa", "VENICE_API_KEY", ""],
    ["AI_VEKTOR=kapali ise", "AI_VEKTOR", "kapali"],
  ])("%s servise hiç gitmez ve kapalı olduğunu söyler", async (_, ad, deger) => {
    vi.stubEnv(ad, deger);
    const { aramaVektoru, benzerlikAcik, vektorleriTamamla } = await yukle();
    expect(benzerlikAcik()).toBe(false);
    expect(await aramaVektoru("masa")).toBeNull();
    await vektorleriTamamla();
    expect(vektorlestir).not.toHaveBeenCalled();
    expect(bekleyenleriIsle).not.toHaveBeenCalled();
  });

  it("servis hata verirse null döner; aranan metni günlüğe yazmaz", async () => {
    vektorlestir.mockRejectedValue(new Error("402"));
    const { aramaVektoru } = await yukle();
    expect(await aramaVektoru("gizli ürün")).toBeNull();
    expect(gunluk).toHaveBeenCalledOnce();
    expect(JSON.stringify(gunluk.mock.calls)).not.toContain("gizli");
  });

  it("geciken servis aramayı en çok 4 saniye bekletir", async () => {
    vektorlestir.mockReturnValue(new Promise(() => {}));
    const { aramaVektoru } = await yukle();
    const sonuc = aramaVektoru("masa");
    await vi.advanceTimersByTimeAsync(4_000);
    expect(await sonuc).toBeNull();
  });
});

describe("vektorleriTamamla", () => {
  it("aynı anda tek hesap çalışır, hata fırlatmaz ve bir dakika beklemeden yeniden denemez", async () => {
    let bitir!: (hata: Error) => void;
    bekleyenleriIsle.mockReturnValueOnce(new Promise((_, red) => (bitir = red)));
    const { vektorleriTamamla } = await yukle();
    const ilk = vektorleriTamamla();
    expect(vektorleriTamamla()).toBe(ilk);
    bitir(new Error("bağlantı yok"));
    await expect(ilk).resolves.toBeUndefined();
    await vektorleriTamamla();
    expect(bekleyenleriIsle).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(60_000);
    await vektorleriTamamla();
    expect(bekleyenleriIsle).toHaveBeenCalledTimes(2);
  });
});
