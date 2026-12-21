import "server-only";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

/** Kullanıcının bu ilan için incelenmeyi bekleyen şikâyeti var mı? */
export async function bekleyenSikayetimVar(gonderiId: string, kullaniciId: string): Promise<boolean> {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("ilan_sikayetleri")
    .select("id")
    .eq("gonderi_id", gonderiId)
    .eq("sikayet_eden_id", kullaniciId)
    .eq("durum", "yeni")
    .maybeSingle();
  if (error) throw new Error("Şikâyet okunamadı.", { cause: error });
  return data !== null;
}
