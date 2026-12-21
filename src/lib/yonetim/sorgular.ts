import "server-only";
import { connection } from "next/server";
import { z } from "zod";
import { gonderiOku } from "@/lib/gonderi/sorgular";
import { hedefinKayitlari } from "@/lib/islem-kaydi/liste";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import {
  ilanSikayetleri,
  kullaniciAyrintisi,
  kullaniciListesi,
  sikayetListesi,
  yonetimOzeti,
} from "./liste";

/*
 * Rolü sayfa denetler (`YoneticiSayfasi`); RLS ve işlevler yönetici olmayana bu
 * kayıtları vermez.
 */

export async function ozetOku() {
  await connection();
  return yonetimOzeti(await sunucuIstemcisi());
}

export async function sikayetleriListele(secenekler: Parameters<typeof sikayetListesi>[1]) {
  await connection();
  return sikayetListesi(await sunucuIstemcisi(), secenekler);
}

export async function kullanicilariListele(secenekler: Parameters<typeof kullaniciListesi>[1]) {
  await connection();
  return kullaniciListesi(await sunucuIstemcisi(), secenekler);
}

/** İlan, sahibi ve şikâyetleri. İlan yoksa null. */
export async function ilanDosyasiOku(id: string) {
  const gonderi = await gonderiOku(id);
  if (!gonderi) return null;
  const supabase = await sunucuIstemcisi();
  const [sikayetler, sahip] = await Promise.all([
    ilanSikayetleri(supabase, id),
    kullaniciAyrintisi(supabase, gonderi.sahip_id),
  ]);
  return { gonderi, sikayetler, sahip };
}

/** Kullanıcı ve hesabı hakkındaki son kararlar. */
export async function kullaniciDosyasiOku(id: string) {
  if (!z.guid().safeParse(id).success) return null;
  await connection();
  const supabase = await sunucuIstemcisi();
  const [kullanici, kayitlar] = await Promise.all([
    kullaniciAyrintisi(supabase, id),
    hedefinKayitlari(supabase, "profiller", id),
  ]);
  return kullanici && { kullanici, kayitlar };
}
