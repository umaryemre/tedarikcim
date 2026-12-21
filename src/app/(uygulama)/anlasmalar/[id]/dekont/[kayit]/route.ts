import { z } from "zod";
import { belgeYaniti, belgeYok } from "@/lib/form/belge-yaniti";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

const parametreler = z.object({ id: z.uuid(), kayit: z.uuid() });

/**
 * Dekontu kısa ömürlü imzalı bağlantıyla açar. Kayıt ve dosya istek sahibinin
 * kendi oturumuyla okunur: taraflar her zaman, yönetici yalnızca itiraz varsa
 * (depo kuralı) açabilir.
 */
export async function GET(
  _istek: Request,
  { params }: RouteContext<"/anlasmalar/[id]/dekont/[kayit]">,
) {
  const girdi = parametreler.safeParse(await params);
  if (!girdi.success) return belgeYok();

  const supabase = await sunucuIstemcisi();
  const { data: kayit } = await supabase
    .from("kapora_kayitlari")
    .select("dekont_yolu")
    .eq("id", girdi.data.kayit)
    .eq("anlasma_id", girdi.data.id)
    .not("olay_id", "is", null)
    .maybeSingle();
  return belgeYaniti(supabase, "dekontlar", kayit?.dekont_yolu);
}
