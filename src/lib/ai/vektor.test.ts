import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const vektorlestir = vi.hoisted(() => vi.fn());
const bekleyenleriIsle = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
const after = vi.hoisted(() => vi.fn());
vi.mock("next/server", () => ({ after }));
vi.mock("next/cache", () => ({ unstable_cache: (is: unknown) => is }));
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

  it("6 saniyede gelen yanıtı bekler", async () => {
    vektorlestir.mockReturnValue(new Promise((tamam) => setTimeout(() => tamam([[1]]), 6_000)));
    const { aramaVektoru } = await yukle();
    const sonuc = aramaVektoru("masa");
    await vi.advanceTimersByTimeAsync(6_000);
    expect(await sonuc).toBe("[1]");
  });

  it("kişisel veri saklama anahtarına girmez", async () => {
    vektorlestir.mockResolvedValue([[1]]);
    const { aramaVektoru } = await yukle();
    await aramaVektoru("masa, beni 0532 123 45 67 numaradan arayın");
    expect(JSON.stringify(vektorlestir.mock.calls)).not.toContain("0532");
  });

  it("geciken servis aramayı en çok 10 saniye bekletir; hesap arkada biter", async () => {
    let bitir!: (vektorler: number[][]) => void;
    vektorlestir.mockReturnValue(new Promise((tamam) => (bitir = tamam)));
    after.mockClear();
    const { aramaVektoru } = await yukle();
    const sonuc = aramaVektoru("masa");
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await sonuc).toBeNull();
    const arkada = after.mock.calls[0][0]();
    bitir([[2]]);
    expect(await arkada).toBe("[2]");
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
