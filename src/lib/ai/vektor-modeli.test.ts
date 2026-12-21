import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import type { Database } from "@/lib/supabase/veritabani";
import { bekleyenleriIsle, type Taraf } from "./vektor-modeli";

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
  it("bekleyen yoksa modeli yüklemez", async () => {
    const modeliAl = vi.fn();
    expect(await bekleyenleriIsle(sahteIstemci([]).istemci, modeliAl, { sure: 1000 })).toBe(0);
    expect(modeliAl).not.toHaveBeenCalled();
  });

  it("talep ile firma metnini ayrı tarafta hesaplar, paket paket bitirir", async () => {
    const { istemci, yazilan } = sahteIstemci([
      kayit("1", "talep"), kayit("2", "tanitim"), kayit("3", "parca"), kayit("4", "urun"), kayit("5", "yetenek"),
    ]);
    const cagrilar: [string[], Taraf][] = [];
    const modeliAl = vi.fn(async () => async (metinler: string[], taraf: Taraf) => {
      cagrilar.push([metinler, taraf]);
      return metinler.map((metin) => [metin.length, taraf === "aranan" ? 1 : 0]);
    });
    expect(await bekleyenleriIsle(istemci, modeliAl, { sure: 1000, paket: 4 })).toBe(5);
    expect(modeliAl).toHaveBeenCalledOnce();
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
    expect(await bekleyenleriIsle(istemci, async () => hesapla, { sure: 1000 })).toBe(0);
    expect(hesapla).toHaveBeenCalledOnce();
  });
});
