import type { NextConfig } from "next";

// İlan görselleri özel depodan imzalı bağlantıyla gelir; başka adres kabul edilmez.
const depo = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL("/storage/v1/object/sign/gonderi-gorselleri/**", process.env.NEXT_PUBLIC_SUPABASE_URL)
  : null;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: depo
      ? [
          {
            protocol: depo.protocol === "https:" ? "https" : "http",
            hostname: depo.hostname,
            port: depo.port,
            pathname: depo.pathname,
          },
        ]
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
