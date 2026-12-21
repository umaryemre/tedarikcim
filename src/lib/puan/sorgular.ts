import "server-only";
import { connection } from "next/server";
import { z } from "zod";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { puanListesi } from "./liste";

/** Herkese açık firma profili; ortalamalar firmada saklanır, burada hesaplanmaz. */
export async function firmaProfiliOku(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  await connection();
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("firmalar")
    .select(
      `id, sahip_id, ad, sehir, ilce, aciklama, yetenekler, dogrulandi, olusturulma, puan_ortalamasi,
       puan_sayisi, kalite_ortalamasi, teslim_ortalamasi, iletisim_ortalamasi, odeme_ortalamasi,
       tamamlanan_is_sayisi`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Firma okunamadı.", { cause: error });
  return data;
}

export type FirmaProfili = NonNullable<Awaited<ReturnType<typeof firmaProfiliOku>>>;

export async function firmaPuanlariniOku(secenekler: Parameters<typeof puanListesi>[1]) {
  await connection();
  return puanListesi(await sunucuIstemcisi(), secenekler);
}

/** Anlaşmadaki puanlar: tarafın kendi verdiği ve açıldıysa karşı tarafınki. */
export async function anlasmaPuanlariniOku(anlasmaId: string) {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase.rpc("anlasma_puanlari", { p_anlasma_id: anlasmaId });
  if (error) throw new Error("Puanlar okunamadı.", { cause: error });
  return {
    benim: data.find(({ benim }) => benim) ?? null,
    karsi: data.find(({ benim }) => !benim) ?? null,
  };
}

/** Kişinin firma sayfasının adresi; firması yoksa null. */
export async function firmaYoluOku(sahipId: string): Promise<string | null> {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("firmalar")
    .select("id")
    .eq("sahip_id", sahipId)
    .maybeSingle();
  if (error) throw new Error("Firma okunamadı.", { cause: error });
  return data && `/firma/${data.id}`;
}
