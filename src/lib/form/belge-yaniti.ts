import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/veritabani";

const BAGLANTI_SURESI = 60; // saniye; üst sınır 5 dakikadır

/**
 * Özel depodaki belgeyi, istek sahibinin oturumuyla üretilen kısa ömürlü bağlantıya
 * yönlendirir. "Yetki yok" ile "bulunamadı" aynı yanıtı verir.
 */
export async function belgeYaniti(
  supabase: SupabaseClient<Database>,
  depo: string,
  yol: string | null | undefined,
): Promise<Response> {
  const { data } = yol
    ? await supabase.storage.from(depo).createSignedUrl(yol, BAGLANTI_SURESI)
    : { data: null };
  if (!data) return belgeYok();
  return new Response(null, {
    status: 302,
    headers: {
      Location: data.signedUrl,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export function belgeYok(): Response {
  return new Response("Belge bulunamadı ya da görme yetkiniz yok.", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" },
  });
}
