import { beforeEach, describe, expect, it, vi } from "vitest";
import { talepGorevi } from "./gorevler";
import { oneriYaniti } from "./oneri";
import { sahteSaglayici } from "./sahte";
import type { Saglayici } from "./saglayici";
import { AI_HATASI, AI_KAPALI, KOTA_DOLDU } from "./sema";

const taklit = vi.hoisted(() => ({
  oturum: null as null | { kullaniciId: string; roller: string[]; aski: unknown },
  saglayici: null as unknown,
  hizSiniri: vi.fn(),
  hakAl: vi.fn(),
  kullanimiYaz: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: (is: () => unknown) => void is() }));
vi.mock("@/lib/yetki/oturum", () => ({
  islemOturumu: async () => {
    if (taklit.oturum?.aski) throw Object.assign(new Error("Hesap askıda."), { code: "AH001" });
    return taklit.oturum;
  },
  rolVarMi: ({ roller }: { roller: string[] }, ...istenen: string[]) => istenen.some((rol) => roller.includes(rol)),
}));
vi.mock("@/lib/yetki/hiz-siniri", () => ({ hizSiniri: taklit.hizSiniri }));
vi.mock("./ayarlar", () => ({ saglayici: () => taklit.saglayici, modelAdi: () => "test-modeli" }));
vi.mock("./kullanim", () => ({ hakAl: taklit.hakAl, kullanimiYaz: taklit.kullanimiYaz }));

const METIN = "Elektrikli yükselen masa. 250 adet lazım.";
const iste = (govde: unknown = { aciklama: METIN }, ek: RequestInit = {}) =>
  oneriYaniti(
    talepGorevi,
    new Request("http://site.test/api/ai/talep", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(govde),
      ...ek,
    }),
  );
const olaylar = async (yanit: Response) =>
  (await yanit.text()).trim().split("\n").map((satir) => JSON.parse(satir));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  taklit.oturum = { kullaniciId: "k1", roller: ["alici"], aski: null };
  taklit.saglayici = sahteSaglayici(0);
  taklit.hizSiniri.mockResolvedValue(null);
  taklit.hakAl.mockResolvedValue("kayit-1");
  taklit.kullanimiYaz.mockResolvedValue(19);
});

describe("istek reddi", () => {
  it.each([
    ["oturumsuz", 401, () => { taklit.oturum = null; }],
    ["alıcı olmayan", 403, () => { taklit.oturum!.roller = ["uretici", "toptanci", "yonetici"]; }],
    ["askıdaki hesap", 500, () => { taklit.oturum!.aski = {}; }],
    ["anahtar yok", 503, () => { taklit.saglayici = null; }],
    ["hız sınırı", 429, () => taklit.hizSiniri.mockResolvedValue({ tamam: false, hata: "Çok fazla deneme" })],
    ["kota dolu", 429, () => taklit.hakAl.mockResolvedValue(null)],
    ["kota okunamadı", 500, () => taklit.hakAl.mockRejectedValue(new Error("bağlantı yok"))],
  ])("%s", async (_ad, durum, hazirla) => {
    const cagir = vi.fn(taklit.saglayici as Saglayici);
    taklit.saglayici = cagir;
    hazirla();
    const yanit = await iste();
    expect(yanit.status).toBe(durum);
    expect((await yanit.json()).hata).toMatch(/\p{L}+/u);
    expect(cagir).not.toHaveBeenCalled();
  });

  it("anahtar yokken ve kota dolunca anlaşılır ileti verir", async () => {
    taklit.hakAl.mockResolvedValue(null);
    expect(await (await iste()).json()).toEqual({ hata: KOTA_DOLDU, kotaDoldu: true });
    taklit.saglayici = null;
    expect(await (await iste()).json()).toEqual({ hata: AI_KAPALI });
    expect(taklit.hakAl).toHaveBeenCalledTimes(1);
  });

  it("geçersiz girdi hak harcamaz", async () => {
    for (const govde of [{}, { aciklama: "kısa" }, { aciklama: "a".repeat(5001) }, null]) {
      expect((await iste(govde)).status).toBe(400);
    }
    expect((await iste(undefined, { headers: { "Content-Type": "text/plain" } })).status).toBe(415);
    expect((await iste(undefined, { body: "{bozuk" })).status).toBe(400);
    expect(taklit.hakAl).not.toHaveBeenCalled();
  });

  it("parçalı gönderilen büyük gövde, boyut başlığı olmasa da sınırda bırakılır", async () => {
    let gonderilen = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(denetleyici) {
        gonderilen += 10_000;
        denetleyici.enqueue(new TextEncoder().encode("a".repeat(10_000)));
        if (gonderilen >= 5_000_000) denetleyici.close();
      },
    });
    expect((await iste(undefined, { body, duplex: "half" } as RequestInit)).status).toBe(413);
    expect(gonderilen).toBeLessThan(200_000);
  });
});

describe("akış", () => {
  it("satırları akıtır, sonucu ve kalan hakkı verir, kullanımı yazar", async () => {
    const yanit = await iste();
    expect(yanit.headers.get("content-type")).toContain("application/x-ndjson");
    const gelen = await olaylar(yanit);
    expect(gelen.slice(0, -1).every(({ tur }) => tur === "ilerleme")).toBe(true);
    expect(gelen.length).toBeGreaterThan(2);
    expect(gelen.at(-1)).toMatchObject({ tur: "sonuc", kalan: 19, veri: { adet: 250 } });
    expect(taklit.hakAl).toHaveBeenCalledWith("k1", "talep", "test-modeli");
    expect(taklit.kullanimiYaz).toHaveBeenCalledWith("k1", "kayit-1", "tamam", expect.objectContaining({ onbellek: 0 }));
    expect(taklit.kullanimiYaz.mock.calls[0][3].cikti).toBeGreaterThan(0);
  });

  it("servis hatasında genel ileti verir; ayrıntı ve metin sızmaz", async () => {
    taklit.saglayici = async () => {
      throw Object.assign(new Error(`gizli ayrıntı ${METIN}`), { status: 529 });
    };
    expect(await olaylar(await iste())).toEqual([{ tur: "hata", hata: AI_HATASI }]);
    expect(taklit.kullanimiYaz).toHaveBeenCalledWith("k1", "kayit-1", "hata", { girdi: 0, onbellek: 0, cikti: 0 });
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("gizli");
  });

  it("zaman aşımında hata verir", async () => {
    const zamanAsimi = vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort(new DOMException("", "TimeoutError")));
    expect((await olaylar(await iste())).at(-1)).toEqual({ tur: "hata", hata: AI_HATASI });
    expect(taklit.kullanimiYaz.mock.calls[0][2]).toBe("hata");
    zamanAsimi.mockRestore();
  });

  it("kullanıcı vazgeçince model isteği kesilir ve iptal yazılır", async () => {
    let sinyal: AbortSignal | undefined;
    taklit.saglayici = ((istek) => {
      sinyal = istek.sinyal;
      return sahteSaglayici(5)(istek);
    }) satisfies Saglayici;
    const okuyucu = (await iste()).body!.getReader();
    await okuyucu.read();
    await okuyucu.cancel();
    await vi.waitFor(() => expect(taklit.kullanimiYaz).toHaveBeenCalled());
    expect(sinyal!.aborted).toBe(true);
    expect(taklit.kullanimiYaz.mock.calls[0][2]).toBe("iptal");
  });
});
