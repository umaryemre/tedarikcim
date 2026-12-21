import { afterEach, expect, it, vi } from "vitest";
import { cerezAyarlari } from "./ortam";

afterEach(() => vi.unstubAllEnvs());

it("oturum çerezi yayında yalnızca https ile gider, yerelde çalışmaya devam eder", () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://proje.supabase.co");
  expect(cerezAyarlari()).toEqual({ secure: true, sameSite: "lax", path: "/" });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  expect(cerezAyarlari().secure).toBe(false);
});
