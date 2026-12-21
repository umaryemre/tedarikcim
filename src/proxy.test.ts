import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Oturumsuz kullanıcı: Auth'a ulaşıldı, belirteç yok.
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      getClaims: async () => ({ data: null, error: null }),
      getUser: async () => ({ data: { user: null }, error: null }),
    },
  }),
}));

const { proxy } = await import("./proxy");

function istek(yol: string, ek: { method?: string; headers?: Record<string, string> } = {}) {
  return new NextRequest(new URL(yol, "http://localhost:3000"), ek);
}

describe("proxy", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_deneme");
  });

  it("site adresi tanımlıysa www isteğini oturum denetiminden önce tek adrese kalıcı yönlendirir", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://tedarikcim.example");
    const yanit = await proxy(
      new NextRequest("https://www.tedarikcim.example/anlasmalar?sayfa=2", { headers: { host: "www.tedarikcim.example" } }),
    );
    expect(yanit.status).toBe(308);
    expect(yanit.headers.get("location")).toBe("https://tedarikcim.example/anlasmalar?sayfa=2");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
  });

  it("oturumsuz ziyaretçiyi korunan sayfadan girişe yönlendirir", async () => {
    const yanit = await proxy(istek("/anlasmalar"));
    expect(yanit.status).toBe(307);
    expect(yanit.headers.get("location")).toContain("/giris?donus=%2Fanlasmalar");
  });

  it("oturumu düşmüş sunucu işlemini yönlendirmez; işlem kendi iletisini döner", async () => {
    const yanit = await proxy(istek("/gonderi/yeni", { method: "POST", headers: { "next-action": "abc" } }));
    expect(yanit.headers.get("location")).toBeNull();
    expect(yanit.status).toBe(200);
  });

  it("işlem başlığı olmayan POST yine yönlendirilir", async () => {
    const yanit = await proxy(istek("/gonderi/yeni", { method: "POST" }));
    expect(yanit.status).toBe(307);
  });
});
