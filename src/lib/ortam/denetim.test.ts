import { afterEach, describe, expect, it, vi } from "vitest";
import { register } from "@/instrumentation";
import { ORTAM_DEGISKENLERI, ortamiDenetle, ortamRaporu } from "./denetim";

const TAM = {
  NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_xyz",
  SUPABASE_SECRET_KEY: "sb_secret_xyz",
  NEXT_PUBLIC_SITE_URL: "https://tedarikcim.example",
  NEXT_PUBLIC_ILETISIM_EPOSTA: "kvkk@tedarikcim.example",
};

const adlar = (ortam: Record<string, string | undefined>, uretim = false) =>
  ortamiDenetle(ortam, uretim).map(({ ad, onem }) => `${onem}:${ad}`);

describe("ortamiDenetle", () => {
  it("tam ayarda sorun bulmaz", () => {
    expect(ortamiDenetle(TAM, true)).toEqual([]);
  });

  it("eksik zorunlu değişkenleri adıyla söyler", () => {
    expect(adlar({})).toEqual([
      "hata:NEXT_PUBLIC_SUPABASE_URL",
      "hata:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "hata:SUPABASE_SECRET_KEY",
    ]);
    expect(adlar({ ...TAM, SUPABASE_SECRET_KEY: "  " })).toEqual(["hata:SUPABASE_SECRET_KEY"]);
  });

  it("yerelde isteğe bağlıları istemez, yayında site ve iletişim adresini uyarır", () => {
    const yerel = { ...TAM, NEXT_PUBLIC_SITE_URL: undefined, NEXT_PUBLIC_ILETISIM_EPOSTA: undefined };
    expect(adlar(yerel)).toEqual([]);
    expect(adlar(yerel, true)).toEqual(["uyari:NEXT_PUBLIC_SITE_URL", "uyari:NEXT_PUBLIC_ILETISIM_EPOSTA"]);
    expect(adlar({ ...yerel, VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" }, true)).toEqual([
      "uyari:NEXT_PUBLIC_ILETISIM_EPOSTA",
    ]);
  });

  it("yayında http Supabase adresini yalnızca yerel sunucuda kabul eder", () => {
    expect(adlar({ ...TAM, NEXT_PUBLIC_SUPABASE_URL: "http://abc.supabase.co" }, true)).toEqual([
      "hata:NEXT_PUBLIC_SUPABASE_URL",
    ]);
    expect(adlar({ ...TAM, NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321" }, true)).toEqual([]);
    expect(adlar({ ...TAM, NEXT_PUBLIC_SUPABASE_URL: "supabase" })).toEqual(["hata:NEXT_PUBLIC_SUPABASE_URL"]);
  });

  it("anahtarların yer değiştirmesini yakalar", () => {
    const ters = {
      ...TAM,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_xyz",
      SUPABASE_SECRET_KEY: "sb_publishable_xyz",
    };
    expect(adlar(ters)).toEqual(["hata:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "hata:SUPABASE_SECRET_KEY"]);
  });

  it("yapay zekâ ayarlarının biçimini denetler", () => {
    expect(
      adlar({
        ...TAM,
        AI_TALEP_MODELI: "model adı",
        AI_PARCA_MODELI: "claude-sonnet-5-5",
        AI_GUNLUK_KOTA: "yirmi",
        AI_SAGLAYICI: "gercek",
        AI_VEKTOR: "acik",
      }),
    ).toEqual(["uyari:AI_TALEP_MODELI", "uyari:AI_GUNLUK_KOTA", "uyari:AI_SAGLAYICI", "uyari:AI_VEKTOR"]);
    expect(adlar({ ...TAM, AI_SAGLAYICI: "sahte" })).toEqual([]);
    expect(adlar({ ...TAM, AI_SAGLAYICI: "sahte" }, true)).toEqual(["uyari:AI_SAGLAYICI"]);
  });

  it("örnek veri şeridi yalnızca \"1\" ile açılır, başka değeri uyarır", () => {
    expect(adlar({ ...TAM, NEXT_PUBLIC_ORNEK_VERI: "1" }, true)).toEqual([]);
    expect(adlar({ ...TAM, NEXT_PUBLIC_ORNEK_VERI: "evet" })).toEqual(["uyari:NEXT_PUBLIC_ORNEK_VERI"]);
  });

  it("listede bütün denetlenen adlar vardır", () => {
    const liste = new Set(ORTAM_DEGISKENLERI.map(({ ad }) => ad));
    const hepsi = ortamiDenetle(
      {
        AI_TALEP_MODELI: "x",
        AI_PARCA_MODELI: "x",
        AI_GUNLUK_KOTA: "x",
        AI_SAGLAYICI: "x",
        AI_VEKTOR: "x",
        NEXT_PUBLIC_ORNEK_VERI: "x",
      },
      true,
    );
    for (const { ad } of hepsi) expect(liste.has(ad), ad).toBe(true);
  });
});

describe("ortamRaporu", () => {
  it("değeri değil yalnızca adı yazar", () => {
    const rapor = ortamRaporu(ortamiDenetle({ ...TAM, SUPABASE_SECRET_KEY: "sb_publishable_GIZLI" }, false));
    expect(rapor).toContain("SUPABASE_SECRET_KEY");
    expect(rapor).toContain("1 eksik ya da yanlış değer");
    expect(rapor).not.toContain("GIZLI");
  });
});

describe("register", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("açılışta eksik değişkeni günlüğe hata olarak yazar", () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const hata = vi.spyOn(console, "error").mockImplementation(() => {});
    register();
    expect(hata).toHaveBeenCalledOnce();
    expect(String(hata.mock.calls[0][0])).toContain("✗ NEXT_PUBLIC_SUPABASE_URL tanımlı değil");
  });

  it("derleme sırasında ve uç çalışma ortamında bir şey yazmaz", () => {
    const hata = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_RUNTIME", "edge");
    register();
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    register();
    expect(hata).not.toHaveBeenCalled();
  });
});
