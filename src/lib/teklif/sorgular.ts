import "server-only";
import { connection } from "next/server";
import { z } from "zod";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { karsilastirma, verilenTeklifler } from "./liste";

const kimlikGecerli = (id: string) => z.uuid().safeParse(id).success;

export async function verilenTeklifleriOku(secenekler: Parameters<typeof verilenTeklifler>[1]) {
  await connection();
  return verilenTeklifler(await sunucuIstemcisi(), secenekler);
}

/** Anlaşma yapılmış kapsamlar: parça kimliği, talebin tamamı için null. */
export async function anlasilanKapsamlariOku(gonderiId: string): Promise<(string | null)[]> {
  await connection();
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase.rpc("anlasilan_kapsamlar", { p_gonderi_id: gonderiId });
  if (error) throw new Error("Anlaşmalar okunamadı.", { cause: error });
  return data;
}

export async function karsilastirmaOku(gonderiId: string) {
  if (!kimlikGecerli(gonderiId)) return null;
  await connection();
  const supabase = await sunucuIstemcisi();
  const [gonderi, anlasilan] = await Promise.all([
    karsilastirma(supabase, gonderiId),
    anlasilanKapsamlariOku(gonderiId),
  ]);
  return gonderi && { gonderi, anlasilan };
}

/** İlan sahibine: karar bekleyen teklif sayısı. */
export async function bekleyenTeklifSayisi(gonderiId: string): Promise<number> {
  await connection();
  const supabase = await sunucuIstemcisi();
  const { count, error } = await supabase
    .from("teklifler")
    .select("id", { count: "exact", head: true })
    .eq("gonderi_id", gonderiId)
    .eq("durum", "beklemede");
  if (error) throw new Error("Teklif sayısı okunamadı.", { cause: error });
  return count ?? 0;
}

/** Firmanın bu ilandaki bekleyen teklifleri; en fazla tamamı ve her parça için birer tane. */
export async function bekleyenTekliflerim(gonderiId: string, verenId: string) {
  await connection();
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("teklifler")
    .select("id, parca_id, birim_fiyat_kurus, durum, gecerlilik_tarihi")
    .eq("gonderi_id", gonderiId)
    .eq("veren_id", verenId)
    .eq("durum", "beklemede")
    .order("olusturulma")
    .limit(50);
  if (error) throw new Error("Teklifler okunamadı.", { cause: error });
  return data;
}

/** Düzenlenecek teklif: yalnızca verenin kendi, karar verilmemiş teklifi. */
export async function duzenlenecekTeklif(id: string, verenId: string) {
  if (!kimlikGecerli(id)) return null;
  await connection();
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("teklifler")
    .select(
      `id, parca_id, birim_fiyat_kurus, en_az_adet, sure_gun, numune, numune_ucreti_kurus,
       kalip_maliyeti_kurus, not_metni, gecerlilik_tarihi,
       gonderi:gonderiler!teklifler_gonderi_id_fkey(id, baslik, adet),
       parca:gonderi_parcalari!teklifler_parca_fk(id, ad, adet)`,
    )
    .eq("id", id)
    .eq("veren_id", verenId)
    .eq("durum", "beklemede")
    .maybeSingle();
  if (error) throw new Error("Teklif okunamadı.", { cause: error });
  return data;
}

export type DuzenlenecekTeklif = NonNullable<Awaited<ReturnType<typeof duzenlenecekTeklif>>>;
