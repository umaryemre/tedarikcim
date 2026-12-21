import { ortamiDenetle, ortamRaporu } from "@/lib/ortam/denetim";

/**
 * Sunucu açılırken bir kez çalışır: eksik ya da yanlış ortam değişkenini adıyla günlüğe
 * yazar. Uygulamayı durdurmaz; Supabase ayarsız önizlemede tanıtım ve yasal sayfalar
 * açılabilmelidir. Veritabanı isteyen sayfa, istek anında yine değişkenin adını söyler
 * (`src/lib/supabase/ortam.ts`).
 */
export function register(): void {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Derleme sırasında değişken beklenmez (CI anahtarsız derler).
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const sorunlar = ortamiDenetle(process.env, process.env.NODE_ENV === "production");
  if (sorunlar.length === 0) return;
  const rapor = ortamRaporu(sorunlar);
  if (sorunlar.some(({ onem }) => onem === "hata")) console.error(rapor);
  else console.warn(rapor);
}
