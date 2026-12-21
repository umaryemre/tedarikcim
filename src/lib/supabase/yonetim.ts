import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdresi } from "./ortam";
import type { Database } from "./veritabani";

/**
 * RLS'yi aşan yönetim istemcisi. Yalnızca kullanıcıya yetki verilmeyen sunucu
 * işlerinde kullanılır; çağıran, yetkiyi kendisi denetler.
 */
export function yonetimIstemcisi() {
  const anahtar = process.env.SUPABASE_SECRET_KEY;
  if (!anahtar) throw new Error("SUPABASE_SECRET_KEY tanımlı değil. .env.example dosyasına bakın.");
  return createClient<Database>(supabaseAdresi(), anahtar, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
