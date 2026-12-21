import "server-only";
import { connection } from "next/server";
import { z } from "zod";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import type { Taraf } from "./kurallar";
import { anlasmaAyrintisi, anlasmaListesi } from "./liste";

export async function anlasmalarimiOku(secenekler: Parameters<typeof anlasmaListesi>[1]) {
  await connection();
  return anlasmaListesi(await sunucuIstemcisi(), secenekler);
}

/** Yalnızca anlaşmanın tarafına döner; `ben` kullanıcının hangi taraf olduğudur. */
export async function anlasmaOku(id: string, kullaniciId: string) {
  if (!z.uuid().safeParse(id).success) return null;
  await connection();
  const anlasma = await anlasmaAyrintisi(await sunucuIstemcisi(), id);
  if (!anlasma) return null;
  const ben: Taraf | null =
    anlasma.alici_id === kullaniciId
      ? "alici"
      : anlasma.saglayici_id === kullaniciId
        ? "saglayici"
        : null;
  return ben && { anlasma, ben };
}
