import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { z } from "zod";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { akisSayfasi, ilanKartlari, type AkisGonderisi, type AkisSecenekleri } from "./akis";
import { gorselAdresi } from "./gorseller";

/** Akış sayfası; kartlardaki kapak görselinin imzalı adresiyle birlikte. */
export async function akisOku(secenekler: AkisSecenekleri) {
  await connection();
  const { gonderiler, ...kalan } = await akisSayfasi(await sunucuIstemcisi(), secenekler);
  return { ...kalan, gonderiler: await Promise.all(gonderiler.map(kapakEkle)) };
}

async function kapakEkle({ gorseller, ...gonderi }: AkisGonderisi) {
  return { ...gonderi, kapak: await gorselAdresi(gorseller[0]?.yol) };
}

/** Kimliği verilen ilanların kartları; kullanıcının göremediği ilan sonuçta yoktur. */
export async function gonderileriOku(idler: string[]) {
  const ilanlar = await ilanKartlari(await sunucuIstemcisi(), idler);
  return new Map(
    (await Promise.all(ilanlar.map(kapakEkle))).map((gonderi) => [gonderi.id, gonderi]),
  );
}

export type KartGonderisi = Awaited<ReturnType<typeof akisOku>>["gonderiler"][number];

/**
 * İlanın ayrıntısı. Kullanıcının görme yetkisi yoksa RLS satırı vermez ve
 * null döner; ilanın var olup olmadığı belli edilmez.
 */
export const gonderiOku = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  await connection();
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("gonderiler")
    .select(
      `id, sahip_id, tur, baslik, aciklama, kategori_id, adet, sehir, gorunurluk, durum,
       kaldirma_gerekcesi, kaldirilma, son_tarih, olusturulma, kategori:kategoriler(ad), firma(id, ad, sehir, dogrulandi),
       parcalar:gonderi_parcalari(id, ad, aciklama, adet),
       gorseller:gonderi_gorselleri(id, yol)`,
    )
    .eq("id", id)
    .order("sira", { referencedTable: "gonderi_parcalari" })
    .order("sira", { referencedTable: "gonderi_gorselleri" })
    .maybeSingle();
  if (error) throw new Error("İlan okunamadı.", { cause: error });
  if (!data) return null;
  return {
    ...data,
    gorseller: await Promise.all(
      data.gorseller.map(async ({ id: gorselId, yol }) => ({
        id: gorselId,
        adres: await gorselAdresi(yol),
      })),
    ),
  };
});

export type GonderiAyrintisi = NonNullable<Awaited<ReturnType<typeof gonderiOku>>>;

export async function kategorileriOku() {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase.from("kategoriler").select("id, ad, slug").order("sira").limit(100);
  if (error) throw new Error("Kategoriler okunamadı.", { cause: error });
  return data;
}
