import { z } from "zod";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

const BAGLANTI_SURESI = 60; // saniye; üst sınır 5 dakikadır

// seed.sql başvuruları bu adla yazar ama depoya dosya yüklemez. Gerçek yüklemelerin
// adı sunucuda üretilen UUID olduğu için bu adla çakışmaz.
const ORNEK_LEVHA = "/ornek-vergi-levhasi.pdf";

/**
 * Vergi levhasını kısa ömürlü imzalı bağlantıyla açar. Hem başvuru satırı hem
 * dosya, istek sahibinin kendi oturumuyla (RLS altında) okunur; yönetim
 * istemcisi kullanılmaz. "Yetki yok" ile "bulunamadı" aynı yanıtı verir.
 */
export async function GET(_istek: Request, { params }: RouteContext<"/dogrulama/levha/[id]">) {
  const bulunamadi = () =>
    new Response("Vergi levhası bulunamadı ya da görme yetkiniz yok.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" },
    });

  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return bulunamadi();

  const supabase = await sunucuIstemcisi();
  const { data: basvuru } = await supabase
    .from("dogrulama_basvurulari")
    .select("levha_yolu")
    .eq("id", id.data)
    .maybeSingle();
  if (!basvuru) return bulunamadi();

  const { data } = await supabase.storage
    .from("vergi-levhalari")
    .createSignedUrl(basvuru.levha_yolu, BAGLANTI_SURESI);
  const adres =
    data?.signedUrl ?? (basvuru.levha_yolu.endsWith(ORNEK_LEVHA) ? ORNEK_LEVHA : null);
  if (!adres) return bulunamadi();

  return new Response(null, {
    status: 302,
    headers: {
      Location: adres,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
