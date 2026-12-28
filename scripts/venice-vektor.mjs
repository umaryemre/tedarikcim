// Vektör betiklerinin ortak parçası: `src/` dosyalarındaki `@/` kısayolunu çözer ve
// Venice anahtarını ortamdan ya da `.env.local` dosyasından okur; ekrana yazmaz.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  resolve: (ad, baglam, sonraki) =>
    sonraki(ad.startsWith("@/") ? new URL(`../src/${ad.slice(2)}.ts`, import.meta.url).href : ad, baglam),
});
export const { bekleyenleriIsle, veniceVektorlestirici, vektorYaz, VEKTOR_MODELI } = await import(
  "../src/lib/ai/vektor-modeli.ts"
);

export function veniceAnahtari() {
  if (!process.env.VENICE_API_KEY && existsSync(".env.local")) process.loadEnvFile(".env.local");
  const anahtar = process.env.VENICE_API_KEY;
  if (!anahtar) {
    console.error("VENICE_API_KEY yok. .env.local dosyasına ekleyin (docs/YAYIN.md, 3.4).");
    process.exit(1);
  }
  return anahtar;
}
