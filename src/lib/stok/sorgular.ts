import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { z } from "zod";
import { supabaseAdresi } from "@/lib/supabase/ortam";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { katalogSayfasi } from "./katalog";

/** Ürün görselleri herkese açık depodadır; imza gerekmez. */
function gorselAdresi(yol: string | null): string | null {
  return yol && `${supabaseAdresi()}/storage/v1/object/public/urun-gorselleri/${yol}`;
}

export async function katalogOku(secenekler: Parameters<typeof katalogSayfasi>[1]) {
  await connection();
  const { urunler, sonraki } = await katalogSayfasi(await sunucuIstemcisi(), secenekler);
  return {
    sonraki,
    urunler: urunler.map(({ gorsel_yolu, ...urun }) => ({
      ...urun,
      gorsel: gorselAdresi(gorsel_yolu),
    })),
  };
}

export type KartUrunu = Awaited<ReturnType<typeof katalogOku>>["urunler"][number];

/** Ürünün ayrıntısı. Katalogdan kaldırılan ürünü yalnızca sahibi ve yönetici okur (RLS). */
export const urunOku = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  await connection();
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("stok_urunleri")
    .select(
      `id, sahip_id, ad, aciklama, kategori_id, birim, stok_adedi, gorsel_yolu, aktif,
       kaldirilma, kaldirma_gerekcesi,
       kategori:kategoriler(ad), firma(id, ad, sehir, dogrulandi),
       kademeler:fiyat_kademeleri(en_az_adet, birim_fiyat_kurus)`,
    )
    .eq("id", id)
    .order("en_az_adet", { referencedTable: "fiyat_kademeleri" })
    .maybeSingle();
  if (error) throw new Error("Ürün okunamadı.", { cause: error });
  if (!data) return null;
  const { gorsel_yolu, ...urun } = data;
  return { ...urun, gorsel: gorselAdresi(gorsel_yolu) };
});

export type UrunAyrintisi = NonNullable<Awaited<ReturnType<typeof urunOku>>>;

/** Kataloğu süzmek için firmanın adı ve sahibi; bulunamazsa null. */
export async function katalogFirmasiOku(id: unknown) {
  const kimlik = z.uuid().safeParse(id);
  if (!kimlik.success) return null;
  await connection();
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("firmalar")
    .select("id, sahip_id, ad, sehir, dogrulandi")
    .eq("id", kimlik.data)
    .maybeSingle();
  if (error) throw new Error("Firma okunamadı.", { cause: error });
  return data;
}
