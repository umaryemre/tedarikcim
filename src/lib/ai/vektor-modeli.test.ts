import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import type { Database } from "@/lib/supabase/veritabani";
import { bekleyenleriIsle, VEKTOR_BOYUTU, VEKTOR_MODELI, veniceVektorlestirici, type Taraf } from "./vektor-modeli";

type Kayit = { id: string; tur: string; metin: string };

/** Bekleyen kayıtları tutan sahte veritabanı. */
function sahteIstemci(kayitlar: Kayit[], yazilir = true) {
  const yazilan: { id: string; metin: string; vektor: string }[] = [];
  const rpc = vi.fn(async (ad: string, girdi: { p_sinir?: number; p_kayitlar?: typeof yazilan }) => {
    if (ad === "vektor_bekleyenler") {
      const bekleyen = kayitlar.filter(({ id }) => !yazilan.some((kayit) => kayit.id === id));
      return { data: bekleyen.slice(0, girdi.p_sinir), error: null };
    }
    if (yazilir) yazilan.push(...girdi.p_kayitlar!);
    return { data: yazilir ? girdi.p_kayitlar!.length : 0, error: null };
  });
  return { istemci: { rpc } as unknown as SupabaseClient<Database>, yazilan };
}

const kayit = (id: string, tur: string): Kayit => ({ id, tur, metin: `${tur} metni ${id}` });

describe("bekleyenleriIsle", () => {
  it("bekleyen yoksa servise gitmez", async () => {
    const hesapla = vi.fn();
    expect(await bekleyenleriIsle(sahteIstemci([]).istemci, hesapla, { sure: 1000 })).toBe(0);
    expect(hesapla).not.toHaveBeenCalled();
  });

  it("talep ile firma metnini ayrı tarafta hesaplar, paket paket bitirir", async () => {
    const { istemci, yazilan } = sahteIstemci([
      kayit("1", "talep"), kayit("2", "tanitim"), kayit("3", "parca"), kayit("4", "urun"), kayit("5", "yetenek"),
    ]);
    const cagrilar: [string[], Taraf][] = [];
    const hesapla = async (metinler: string[], taraf: Taraf) => {
      cagrilar.push([metinler, taraf]);
      return metinler.map((metin) => [metin.length, taraf === "aranan" ? 1 : 0]);
    };
    expect(await bekleyenleriIsle(istemci, hesapla, { sure: 1000, paket: 4 })).toBe(5);
    expect(cagrilar).toEqual([
      [["talep metni 1", "parca metni 3"], "aranan"],
      [["tanitim metni 2", "urun metni 4"], "sunan"],
      [["yetenek metni 5"], "sunan"],
    ]);
    // Her vektör kendi kaydına yazılır.
    expect(yazilan.map(({ id, vektor }) => [id, vektor])).toEqual([
      ["1", "[13,1]"], ["3", "[13,1]"], ["2", "[15,0]"], ["4", "[12,0]"], ["5", "[15,0]"],
    ]);
  });

  it("yazılamayan kayıtta sonsuza kadar dönmez", async () => {
    const { istemci } = sahteIstemci([kayit("1", "talep")], false);
    const hesapla = vi.fn(async () => [[1]]);
    expect(await bekleyenleriIsle(istemci, hesapla, { sure: 1000 })).toBe(0);
    expect(hesapla).toHaveBeenCalledOnce();
  });
});

describe("veniceVektorlestirici", () => {
  const vektor = (deger: number, boyut = VEKTOR_BOYUTU) => Array<number>(boyut).fill(deger);

  /** Gerçek istek atılmaz: SDK'ya yanıtı taklit eden bir fetch verilir. */
  const taklit = (data: { index: number; embedding: number[] }[]) =>
    vi.fn<typeof fetch>(async () => Response.json({ object: "list", model: VEKTOR_MODELI, data }));
  const govde = (getir: ReturnType<typeof taklit>) => JSON.parse(String(getir.mock.calls[0][1]?.body));

  it("vektörleri girdi sırasıyla döner; boyutu ve modeli ister", async () => {
    const getir = taklit([
      { index: 1, embedding: vektor(2) },
      { index: 0, embedding: vektor(1) },
    ]);
    const sonuc = await veniceVektorlestirici("a", { getir })(["masa", "sandalye"], "sunan");
    expect(sonuc.map(([ilk]) => ilk)).toEqual([1, 2]);
    expect(String(getir.mock.calls[0][0])).toBe("https://api.venice.ai/api/v1/embeddings");
    expect(govde(getir)).toMatchObject({ model: VEKTOR_MODELI, dimensions: 768, input: ["masa", "sandalye"] });
  });

  it("aranan metne talimat ekler; telefon ve e-postayı göndermez", async () => {
    const getir = taklit([{ index: 0, embedding: vektor(1) }]);
    await veniceVektorlestirici("a", { getir })(["bez çanta, 0532 123 45 67, ali@ornek.com"], "aranan");
    const [giden] = govde(getir).input;
    expect(giden).toMatch(/^Instruct: .+\nQuery: bez çanta/);
    expect(giden).not.toMatch(/532|ornek\.com/);
  });

  it("eksik ya da yanlış boyutlu yanıtı kabul etmez; boş girdide istek atmaz", async () => {
    const yanlis = taklit([{ index: 0, embedding: vektor(1, 1024) }]);
    await expect(veniceVektorlestirici("a", { getir: yanlis })(["masa"], "sunan")).rejects.toThrow("boyutta");
    const eksik = taklit([{ index: 0, embedding: vektor(1) }]);
    await expect(veniceVektorlestirici("a", { getir: eksik })(["masa", "raf"], "sunan")).rejects.toThrow("sayıda");
    const bos = taklit([]);
    expect(await veniceVektorlestirici("a", { getir: bos })([], "sunan")).toEqual([]);
    expect(bos).not.toHaveBeenCalled();
  });
});
