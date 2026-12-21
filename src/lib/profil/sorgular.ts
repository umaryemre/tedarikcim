import "server-only";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

/** Kullanıcının firması; henüz eklenmediyse null. */
export async function firmaOku(kullaniciId: string) {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("firmalar")
    .select("id, ad, sehir, ilce, aciklama, yetenekler, kapora_orani, dogrulandi")
    .eq("sahip_id", kullaniciId)
    .maybeSingle();
  if (error) throw new Error("Firma okunamadı.", { cause: error });
  return data;
}

export type Firma = NonNullable<Awaited<ReturnType<typeof firmaOku>>>;
