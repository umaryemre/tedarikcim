import { afterEach, expect, it, vi } from "vitest";
import { gunlukKota, modelAdi, saglayici } from "./ayarlar";

vi.mock("server-only", () => ({}));
afterEach(() => vi.unstubAllEnvs());

it("anahtar yoksa özellik kapalıdır, anahtarla açılır", () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubEnv("AI_SAGLAYICI", "");
  expect(saglayici()).toBeNull();
  vi.stubEnv("ANTHROPIC_API_KEY", "test");
  expect(saglayici()).not.toBeNull();
});

it("sahte sağlayıcı yayında açılmaz", () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubEnv("AI_SAGLAYICI", "sahte");
  expect(saglayici()).not.toBeNull();
  vi.stubEnv("NODE_ENV", "production");
  expect(saglayici()).toBeNull();
});

it("model ve kota ortam değişkeninden gelir", () => {
  expect([modelAdi("talep"), modelAdi("parca"), gunlukKota()]).toEqual(["claude-haiku-5-5", "claude-sonnet-5-5", 20]);
  vi.stubEnv("AI_PARCA_MODELI", "claude-opus-5-5");
  vi.stubEnv("AI_GUNLUK_KOTA", "3");
  expect([modelAdi("parca"), gunlukKota()]).toEqual(["claude-opus-5-5", 3]);
  vi.stubEnv("AI_GUNLUK_KOTA", "çok");
  expect(gunlukKota()).toBe(20);
});
