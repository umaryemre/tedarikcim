import { beforeEach, expect, it, vi } from "vitest";
import { girisYap } from "./islemler";

const taklit = vi.hoisted(() => ({ hizSiniri: vi.fn(), sunucu: vi.fn(), adres: "1.1.1.1" }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/yetki/oturum", () => ({ oturumOku: vi.fn() }));
vi.mock("@/lib/supabase/sunucu", () => ({ sunucuIstemcisi: taklit.sunucu }));
vi.mock("@/lib/yetki/hiz-siniri", () => ({
  hizSiniri: taklit.hizSiniri,
  baglantiAdresi: async () => taklit.adres,
}));

const giris = () => {
  const form = new FormData();
  form.set("eposta", "Kisi@Firma.test");
  form.set("parola", "yanlis");
  return girisYap(null, form);
};

beforeEach(() => {
  taklit.hizSiniri.mockReset().mockResolvedValue(null);
  taklit.sunucu.mockReset().mockResolvedValue({
    auth: { signInWithPassword: async () => ({ data: {}, error: { code: "invalid_credentials" } }) },
  });
});

it("başka adresten yapılan yanlış denemeler sahibinin giriş sayacını doldurmaz", async () => {
  await giris();
  taklit.adres = "2.2.2.2";
  await giris();
  expect(taklit.hizSiniri.mock.calls).toEqual([
    ["giris", "kisi@firma.test 1.1.1.1"],
    ["giris_eposta", "kisi@firma.test"],
    ["giris", "kisi@firma.test 2.2.2.2"],
    ["giris_eposta", "kisi@firma.test"],
  ]);
});

it("sınır aşılınca parola denenmez", async () => {
  const bekle = { tamam: false, hata: "Çok fazla deneme yapıldı. 15 dakika sonra yeniden deneyin." };
  taklit.hizSiniri.mockResolvedValueOnce(bekle);
  expect(await giris()).toEqual(bekle);
  expect(taklit.sunucu).not.toHaveBeenCalled();
});
