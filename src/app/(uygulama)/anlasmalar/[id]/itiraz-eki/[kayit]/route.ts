import { z } from "zod";
import { belgeYaniti, belgeYok } from "@/lib/form/belge-yaniti";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

const parametreler = z.object({
  id: z.uuid(),
  kayit: z.uuid(),
  belge: z.enum(["itiraz", "yanit"]),
});

/**
 * İtirazın ya da yanıtın ekini açar (`?belge=yanit`). Kayıt ve dosya istek
 * sahibinin oturumuyla okunur: taraflar ve itiraz açıldığı için yönetici açabilir.
 */
export async function GET(
  istek: Request,
  { params }: RouteContext<"/anlasmalar/[id]/itiraz-eki/[kayit]">,
) {
  const belge = new URL(istek.url).searchParams.get("belge") ?? "itiraz";
  const girdi = parametreler.safeParse({ ...(await params), belge });
  if (!girdi.success) return belgeYok();

  const supabase = await sunucuIstemcisi();
  const { data: itiraz } = await supabase
    .from("itirazlar")
    .select("ek_yolu, yanit_ek_yolu")
    .eq("id", girdi.data.kayit)
    .eq("anlasma_id", girdi.data.id)
    .not("olay_id", "is", null)
    .maybeSingle();
  return belgeYaniti(
    supabase,
    "itiraz-ekleri",
    girdi.data.belge === "yanit" ? itiraz?.yanit_ek_yolu : itiraz?.ek_yolu,
  );
}
