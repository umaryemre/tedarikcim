import type { NextConfig } from "next";
import { guvenlikBasliklari } from "./src/lib/yetki/guvenlik-basliklari";

// İlan görselleri özel depodan imzalı bağlantıyla, katalog görselleri herkese
// açık depodan gelir; başka adres kabul edilmez.
const depo = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : null;
const GORSEL_YOLLARI = [
  "/storage/v1/object/sign/gonderi-gorselleri/**",
  "/storage/v1/object/public/urun-gorselleri/**",
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: guvenlikBasliklari({
        supabase: process.env.NEXT_PUBLIC_SUPABASE_URL,
        gelistirme: process.env.NODE_ENV === "development",
      }),
    },
  ],
  images: {
    remotePatterns: depo
      ? GORSEL_YOLLARI.map((pathname) => ({
          protocol: depo.protocol === "https:" ? "https" : "http",
          hostname: depo.hostname,
          port: depo.port,
          pathname,
        }))
      : [],
    // Next.js yerel IP'den görsel almaz; yalnızca yerel Supabase'de izin verilir.
    dangerouslyAllowLocalIP: depo?.hostname === "127.0.0.1" || depo?.hostname === "localhost",
  },
  experimental: {
    // Vergi levhası ve ilan görselleri toplamı en fazla 5 MB; form alanları için pay bırakılır.
    serverActions: { bodySizeLimit: "6mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
