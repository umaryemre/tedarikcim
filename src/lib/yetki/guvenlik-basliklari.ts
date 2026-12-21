/**
 * Her yanıta eklenen güvenlik başlıkları (next.config.ts).
 *
 * Sayfaların kabuğu derlemede üretildiği için istek başına değişen `nonce` kullanılamaz;
 * Next.js'in satır içi betikleri `unsafe-inline` ister. Buna karşılık başka adresten betik,
 * çerçeve, eklenti ve form hedefi kabul edilmez, veri yalnızca Supabase'e gönderilir.
 */
export function guvenlikBasliklari({ supabase, gelistirme }: { supabase?: string; gelistirme: boolean }) {
  const depo = supabase ? new URL(supabase).origin : "";
  const canli = depo.replace(/^http/, "ws");
  const kurallar: Record<string, string[]> = {
    "default-src": ["'self'"],
    // React, geliştirme sırasında hata ayrıntısı için eval kullanır.
    "script-src": ["'self'", "'unsafe-inline'", gelistirme ? "'unsafe-eval'" : ""],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", depo],
    "font-src": ["'self'"],
    "connect-src": ["'self'", depo, canli, gelistirme ? "ws:" : ""],
    "object-src": ["'none'"],
    "frame-src": ["'none'"],
    "frame-ancestors": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
  };
  const csp = Object.entries(kurallar)
    .map(([ad, degerler]) => [ad, ...degerler.filter(Boolean)].join(" "))
    .join("; ");
  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}
