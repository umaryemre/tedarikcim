import "server-only";
import { connection } from "next/server";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { bildirimListesi, okunmamisSayisi } from "./liste";

export async function bildirimlerimiOku(secenekler: Parameters<typeof bildirimListesi>[1]) {
  await connection();
  return bildirimListesi(await sunucuIstemcisi(), secenekler);
}

export async function okunmamisBildirimSayisi(kullaniciId: string) {
  await connection();
  return okunmamisSayisi(await sunucuIstemcisi(), kullaniciId);
}
