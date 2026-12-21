import { z } from "zod";
import type { Database } from "@/lib/supabase/veritabani";
import { cokSatir } from "@/lib/gonderi/sema";

export type SikayetNedeni = Database["public"]["Enums"]["sikayet_nedeni"];
export type SikayetDurumu = Database["public"]["Enums"]["sikayet_durumu"];

export const SIKAYET_NEDENLERI = [
  "yaniltici",
  "yasak_urun",
  "iletisim_bilgisi",
  "mukerrer",
  "diger",
] as const satisfies readonly SikayetNedeni[];

export const EN_COK_SIKAYET_ACIKLAMASI = 1000;

export const sikayetSemasi = z
  .object({
    gonderi_id: z.uuid(),
    neden: z.enum(SIKAYET_NEDENLERI, { error: "Şikâyetin nedenini seçin." }),
    aciklama: z
      .string()
      .default("")
      .transform(cokSatir)
      .pipe(
        z
          .string()
          .max(
            EN_COK_SIKAYET_ACIKLAMASI,
            `Açıklama en fazla ${EN_COK_SIKAYET_ACIKLAMASI} karakter olabilir.`,
          ),
      ),
  })
  .refine(({ neden, aciklama }) => neden !== "diger" || aciklama.length >= 10, {
    path: ["aciklama"],
    error: "“Diğer” seçtiniz; sorunu en az 10 karakterle anlatın.",
  });
