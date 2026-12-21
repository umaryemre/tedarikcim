import { z } from "zod";
import { cokSatir } from "@/lib/gonderi/sema";
import { EN_COK_MESAJ } from "./kurallar";

export const sohbetAcSemasi = z.object({ teklif_id: z.uuid() });

export const mesajSemasi = z.object({
  /** Tarayıcı üretir; yeniden gönderilen mesaj ikinci kez yazılmasın diye. */
  id: z.uuid(),
  sohbet_id: z.uuid(),
  icerik: z
    .string({ error: "Mesajınızı yazın." })
    .transform(cokSatir)
    .pipe(
      z
        .string()
        .min(1, "Mesajınızı yazın.")
        .max(EN_COK_MESAJ, `Mesaj en fazla ${EN_COK_MESAJ} karakter olabilir.`),
    ),
});

export const mesajSayfasiSemasi = z.object({
  sohbet_id: z.uuid(),
  imlec: z.string().max(200).nullable(),
});
