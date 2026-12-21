import "server-only";
import { connection } from "next/server";
import { z } from "zod";
import { anlasmaAyrintisi } from "@/lib/anlasma/liste";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { anlasmaItirazlari, itirazListesi, itirazYazismasi } from "./liste";

export async function anlasmaItirazlariniOku(anlasmaId: string) {
  return anlasmaItirazlari(await sunucuIstemcisi(), anlasmaId);
}

export async function itirazlariListele(secenekler: Parameters<typeof itirazListesi>[1]) {
  await connection();
  return itirazListesi(await sunucuIstemcisi(), secenekler);
}

/**
 * Yönetici ekranı: itiraz, anlaşması ve o anlaşmanın bütün itirazları. Rolü sayfa
 * denetler; RLS yönetici olmayana yalnızca kendi anlaşmasını verir.
 */
export async function itirazDosyasiOku(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  await connection();
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("itirazlar")
    .select("anlasma_id")
    .eq("id", id)
    .not("olay_id", "is", null)
    .maybeSingle();
  if (error) throw new Error("İtiraz okunamadı.", { cause: error });
  if (!data) return null;

  const [anlasma, itirazlar] = await Promise.all([
    anlasmaAyrintisi(supabase, data.anlasma_id),
    anlasmaItirazlari(supabase, data.anlasma_id),
  ]);
  const itiraz = itirazlar.find((satir) => satir.id === id);
  return anlasma && itiraz ? { anlasma, itiraz, digerleri: itirazlar.filter((s) => s !== itiraz) } : null;
}

export async function yazismayiOku(secenekler: Parameters<typeof itirazYazismasi>[1]) {
  await connection();
  return itirazYazismasi(await sunucuIstemcisi(), secenekler);
}
