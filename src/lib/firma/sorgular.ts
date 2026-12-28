import "server-only";
import { cache } from "react";
import type { GonderiTuru } from "@/lib/gonderi/kurallar";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

/** Listelenen açık talep sayısı; en yeniler önce. */
export const EN_COK_TALEP = 20;

/** Firmanın teklif verebileceği talep türleri; boşsa firmaya ulaşılamaz. Oturum ister. */
export const firmaTalepTurleri = cache(async (firmaId: string): Promise<GonderiTuru[]> => {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase.rpc("firma_talep_turleri", { p_firma_id: firmaId });
  if (error) throw new Error("Firmaya ulaşma bilgisi okunamadı.", { cause: error });
  return data;
});

/** Kullanıcının, firmanın teklif verebileceği yayındaki talepleri ve daha önce istenip istenmediği. */
export async function istenebilirTalepler({
  kullaniciId,
  firmaId,
  turler,
}: {
  kullaniciId: string;
  firmaId: string;
  turler: GonderiTuru[];
}) {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("gonderiler")
    .select("id, baslik, adet, gorunurluk, olusturulma, istekler:teklif_istekleri(id)")
    .eq("sahip_id", kullaniciId)
    .eq("durum", "yayinda")
    .in("tur", turler)
    .eq("istekler.firma_id", firmaId)
    .order("olusturulma", { ascending: false })
    .order("id", { ascending: false })
    .limit(EN_COK_TALEP);
  if (error) throw new Error("Talepler okunamadı.", { cause: error });
  return data.map(({ istekler, ...talep }) => ({ ...talep, istendi: istekler.length > 0 }));
}
