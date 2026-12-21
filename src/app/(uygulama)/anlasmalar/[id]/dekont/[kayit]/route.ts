import { z } from "zod";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

const BAGLANTI_SURESI = 60; // saniye; üst sınır 5 dakikadır

const parametreler = z.object({ id: z.uuid(), kayit: z.uuid() });

/**
 * Dekontu kısa ömürlü imzalı bağlantıyla açar. Kayıt ve dosya istek sahibinin
 * kendi oturumuyla okunur: taraflar her zaman, yönetici yalnızca itiraz varsa
 * (depo kuralı) açabilir. "Yetki yok" ile "bulunamadı" aynı yanıtı verir.
 */
export async function GET(
  _istek: Request,
  { params }: RouteContext<"/anlasmalar/[id]/dekont/[kayit]">,
) {
  const bulunamadi = () =>
    new Response("Dekont bulunamadı ya da görme yetkiniz yok.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" },
    });

  const girdi = parametreler.safeParse(await params);
  if (!girdi.success) return bulunamadi();

  const supabase = await sunucuIstemcisi();
  const { data: kayit } = await supabase
    .from("kapora_kayitlari")
    .select("dekont_yolu")
    .eq("id", girdi.data.kayit)
    .eq("anlasma_id", girdi.data.id)
    .not("olay_id", "is", null)
    .maybeSingle();
  if (!kayit?.dekont_yolu) return bulunamadi();

  const { data } = await supabase.storage
    .from("dekontlar")
    .createSignedUrl(kayit.dekont_yolu, BAGLANTI_SURESI);
  if (!data) return bulunamadi();

  return new Response(null, {
    status: 302,
    headers: {
      Location: data.signedUrl,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
