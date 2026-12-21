import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cerezAyarlari, supabaseAcikAnahtari, supabaseAdresi } from "./ortam";
import type { Database } from "./veritabani";

/**
 * Sunucu bileşeni, sunucu işlemi ve route handler istemcisi. Oturumu çerezden
 * okur; sorgular kullanıcının yetkisiyle, RLS altında çalışır.
 */
export async function sunucuIstemcisi() {
  const cerezler = await cookies();
  return createServerClient<Database>(supabaseAdresi(), supabaseAcikAnahtari(), {
    cookieOptions: cerezAyarlari(),
    cookies: {
      getAll: () => cerezler.getAll(),
      setAll: (yeniler) => {
        try {
          for (const { name, value, options } of yeniler) cerezler.set(name, value, options);
        } catch {
          // Sunucu bileşeninde çerez yazılamaz; oturumu src/proxy.ts yeniler.
        }
      },
    },
  });
}
