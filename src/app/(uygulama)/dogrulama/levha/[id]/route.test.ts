import { beforeEach, describe, expect, it, vi } from "vitest";

const { satir, imza } = vi.hoisted(() => ({ satir: vi.fn(), imza: vi.fn() }));
vi.mock("@/lib/supabase/sunucu", () => ({
  sunucuIstemcisi: async () => ({
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: satir }) }) }),
    storage: { from: () => ({ createSignedUrl: imza }) },
  }),
}));

import { GET } from "./route";

const ID = "3f0c8a52-6c1e-4b7a-9d55-0a1b2c3d4e5f";
const ac = () => GET(new Request("http://localhost"), { params: Promise.resolve({ id: ID }) });

describe("vergi levhası adresi", () => {
  beforeEach(() => {
    satir.mockReset();
    imza.mockReset().mockResolvedValue({ data: null });
  });

  it("yüklenmiş dosyayı imzalı bağlantıyla açar", async () => {
    satir.mockResolvedValue({ data: { levha_yolu: "k/a.pdf" } });
    imza.mockResolvedValue({ data: { signedUrl: "https://depo/imzali" } });
    expect((await ac()).headers.get("Location")).toBe("https://depo/imzali");
  });

  it("dosyası olmayan örnek başvuruda örnek belgeyi açar", async () => {
    satir.mockResolvedValue({ data: { levha_yolu: "k/ornek-vergi-levhasi.pdf" } });
    const yanit = await ac();
    expect(yanit.status).toBe(302);
    expect(yanit.headers.get("Location")).toBe("/ornek-vergi-levhasi.pdf");
  });

  it("dosyası kayıp gerçek başvuruda 404 verir", async () => {
    satir.mockResolvedValue({ data: { levha_yolu: "k/a.pdf" } });
    expect((await ac()).status).toBe(404);
  });

  it("başvuruyu göremeyen kişiye örnek belgeyi de açmaz", async () => {
    satir.mockResolvedValue({ data: null });
    expect((await ac()).status).toBe(404);
    expect(imza).not.toHaveBeenCalled();
  });
});
