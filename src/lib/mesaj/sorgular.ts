import "server-only";
import { connection } from "next/server";
import { z } from "zod";
import type { Taraf } from "@/lib/anlasma/kurallar";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { mesajSayfasi, sohbetListesi } from "./liste";

export async function sohbetlerimiOku(secenekler: Parameters<typeof sohbetListesi>[1]) {
  await connection();
  return sohbetListesi(await sunucuIstemcisi(), secenekler);
}

/** Sohbet ve son mesajları; yalnızca tarafına döner. */
export async function sohbetOku(id: string, kullaniciId: string) {
  if (!z.uuid().safeParse(id).success) return null;
  await connection();
  const istemci = await sunucuIstemcisi();
  const [{ data: sohbet, error }, sayfa] = await Promise.all([
    istemci
      .from("sohbetler")
      .select(
        `id, baslik, parca_ad, anlasma_id, firma_id, alici_id, alici_ad, saglayici_id, saglayici_ad,
         teklif:teklifler(gonderi_id)`,
      )
      .eq("id", id)
      .maybeSingle(),
    mesajSayfasi(istemci, { sohbetId: id, imlec: null }),
  ]);
  if (error) throw new Error("Sohbet okunamadı.", { cause: error });
  if (!sohbet) return null;
  const ben: Taraf | null =
    sohbet.alici_id === kullaniciId
      ? "alici"
      : sohbet.saglayici_id === kullaniciId
        ? "saglayici"
        : null;
  return ben && { sohbet, ben, sayfa };
}
