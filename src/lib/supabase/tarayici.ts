import { createBrowserClient } from "@supabase/ssr";
import { cerezAyarlari, supabaseAcikAnahtari, supabaseAdresi } from "./ortam";
import type { Database } from "./veritabani";

/** Tarayıcı istemcisi: oturumdaki kullanıcının yetkisiyle, RLS altında çalışır. */
export function tarayiciIstemcisi() {
  return createBrowserClient<Database>(supabaseAdresi(), supabaseAcikAnahtari(), {
    cookieOptions: cerezAyarlari(),
  });
}
