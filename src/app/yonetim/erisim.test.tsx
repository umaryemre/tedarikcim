import { Suspense, type ReactElement, type ReactNode } from "react";
import { readdirSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Rol } from "@/lib/yetki/oturum";

/*
 * Yönetici olmayanın hiçbir yönetim sayfasını ve işlemini kullanamadığını denetler.
 * Sayfalar klasörden okunur: yeni sayfa eklenince kendiliğinden denetlenir. Aynı kuralın
 * veritabanındaki hali tests/yetki/yonetici.test.ts içindedir.
 */

const veritabani = vi.hoisted(() => vi.fn());
const oturum = vi.hoisted(() => ({ deger: null as null | { roller: string[]; aski: unknown } }));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn(), cookies: vi.fn() }));
vi.mock("@/lib/supabase/sunucu", () => ({ sunucuIstemcisi: veritabani }));
vi.mock("@/lib/supabase/yonetim", () => ({ yonetimIstemcisi: veritabani }));
vi.mock("@/lib/yetki/oturum", async () => {
  const oku = async () => oturum.deger;
  return {
    oturumOku: oku,
    islemOturumu: async () => {
      if (oturum.deger?.aski) throw Object.assign(new Error("Hesap askıda."), { code: "AH001" });
      return oturum.deger;
    },
    oturumIste: async () => {
      if (!oturum.deger) throw new Error("GIRISE_YONLENDI");
      return oturum.deger;
    },
    rolVarMi: ({ roller }: { roller: Rol[] }, ...istenen: Rol[]) =>
      istenen.some((rol) => roller.includes(rol)),
  };
});

const ID = "11111111-1111-4111-8111-111111111111";
const girisli = (...roller: Rol[]) => ({ kullaniciId: ID, eposta: "", adSoyad: "", telefon: null, roller, aski: null });

const SAYFALAR = readdirSync(import.meta.dirname, { recursive: true, encoding: "utf8" }).filter((yol) =>
  yol.endsWith("page.tsx"),
);

/** Sayfanın Suspense içindeki asıl içeriğini bulur. */
function icerigiBul(dugum: ReactNode): ReactElement | null {
  if (Array.isArray(dugum)) return dugum.map(icerigiBul).find(Boolean) ?? null;
  if (!dugum || typeof dugum !== "object" || !("props" in dugum)) return null;
  const { type, props } = dugum as ReactElement<{ children?: ReactNode }>;
  return type === Suspense ? (props.children as ReactElement) : icerigiBul(props.children);
}

async function sayfayiCiz(yol: string) {
  const { default: Sayfa } = await import(/* @vite-ignore */ `./${yol}`);
  const icerik = icerigiBul(
    Sayfa({ params: Promise.resolve({ id: ID }), searchParams: Promise.resolve({}) }),
  );
  if (!icerik) throw new Error(`${yol}: Suspense içinde içerik yok`);
  return (icerik.type as (props: unknown) => Promise<ReactElement>)(icerik.props);
}

beforeEach(() => veritabani.mockReset());

describe("yönetim sayfaları", () => {
  it("sayfaların hepsi bulundu", () => expect(SAYFALAR.length).toBeGreaterThanOrEqual(9));

  it.each(SAYFALAR)("%s yönetici olmayana kapalıdır ve veri okumaz", async (yol) => {
    const { YalnizcaYonetici } = await import("@/components/ortak/yalnizca-yonetici");
    oturum.deger = girisli("alici", "uretici", "toptanci");
    expect((await sayfayiCiz(yol)).type).toBe(YalnizcaYonetici);
    oturum.deger = null;
    await expect(sayfayiCiz(yol)).rejects.toThrow("GIRISE_YONLENDI");
    expect(veritabani).not.toHaveBeenCalled();
  });

  it("menü yalnızca yöneticiye çizilir", async () => {
    const { YonetimMenusu } = await import("@/components/yonetim/yonetim-menusu");
    oturum.deger = girisli("alici");
    expect(await YonetimMenusu()).toBeNull();
    oturum.deger = girisli("yonetici");
    expect(await YonetimMenusu()).not.toBeNull();
  });
});

describe("yönetici işlemleri", () => {
  const GEREKCE = "Vergi levhası okunaklı değil.";
  async function islemler() {
    const [yonetim, dogrulama, itiraz] = await Promise.all([
      import("@/lib/yonetim/islemler"),
      import("@/lib/dogrulama/islemler"),
      import("@/lib/itiraz/islemler"),
    ]);
    return [
      [yonetim.ilanKarariVer, { gonderi_id: ID, karar: "kaldir", gerekce: GEREKCE }],
      [yonetim.urunKaldir, { urun_id: ID, gerekce: GEREKCE }],
      [yonetim.hesapAskisiDegistir, { kullanici_id: ID, askida: "1", gerekce: GEREKCE }],
      [dogrulama.basvuruyuOnayla, { basvuru_id: ID }],
      [dogrulama.basvuruyuReddet, { basvuru_id: ID, ret_gerekcesi: GEREKCE }],
      [itiraz.itirazKararVer, { itiraz_id: ID, sonuc: "iptal", gerekce: GEREKCE }],
    ] as const;
  }
  const form = (alanlar: Record<string, string>) => {
    const veri = new FormData();
    for (const [ad, deger] of Object.entries(alanlar)) veri.set(ad, deger);
    return veri;
  };

  it("yönetici olmayanı, oturumsuzu ve askıdakini reddeder; veritabanına gitmez", async () => {
    for (const [islem, alanlar] of await islemler()) {
      oturum.deger = girisli("alici", "uretici", "toptanci");
      expect(await islem(null, form(alanlar)), islem.name).toEqual({
        tamam: false,
        hata: "Bu işlemi yalnızca yönetici yapabilir.",
      });
      oturum.deger = null;
      expect(await islem(null, form(alanlar)), islem.name).toMatchObject({ tamam: false });
      oturum.deger = { ...girisli("yonetici"), aski: { zaman: "", gerekce: "" } };
      const askida = await islem(null, form(alanlar));
      expect(!askida.tamam && askida.hata, islem.name).toContain("askıda");
    }
    expect(veritabani).not.toHaveBeenCalled();
  });

  it("gerekçesiz karar alan hatası verir", async () => {
    oturum.deger = girisli("yonetici");
    for (const [islem, alanlar] of await islemler()) {
      const alan = Object.keys(alanlar).find((ad) => ad.endsWith("gerekce") || ad.endsWith("gerekcesi"));
      if (!alan) continue;
      const sonuc = await islem(null, form({ ...alanlar, [alan]: "  kısa  " }));
      expect(sonuc, islem.name).toMatchObject({ tamam: false, alanHatalari: { [alan]: expect.any(String) } });
    }
    expect(veritabani).not.toHaveBeenCalled();
  });
});
