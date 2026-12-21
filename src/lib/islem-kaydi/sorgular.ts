import "server-only";
import { connection } from "next/server";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { kayitListesi } from "./liste";

export async function kayitlariListele(secenekler: Parameters<typeof kayitListesi>[1]) {
  await connection();
  return kayitListesi(await sunucuIstemcisi(), secenekler);
}
