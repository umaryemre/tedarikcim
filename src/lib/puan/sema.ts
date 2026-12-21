import { z } from "zod";
import { cokSatir } from "@/lib/gonderi/sema";
import type { Taraf } from "@/lib/anlasma/kurallar";
import { EN_COK_YORUM, OLCUT_ETIKETI, type Olcut } from "./kurallar";

const olcut = (ad: Olcut) =>
  z
    .enum(["1", "2", "3", "4", "5"], {
      error: `${OLCUT_ETIKETI[ad]} için 1 ile 5 arasında puan seçin.`,
    })
    .transform(Number);

const ortak = {
  anlasma_id: z.uuid(),
  iletisim: olcut("iletisim"),
  yorum: z
    .string()
    .default("")
    .transform(cokSatir)
    .pipe(z.string().max(EN_COK_YORUM, `En fazla ${EN_COK_YORUM} karakter yazabilirsiniz.`)),
};

/** Alıcının firmaya, firmanın alıcıya verdiği puan. */
export const PUAN_SEMALARI = {
  alici: z.object({
    ...ortak,
    kalite: olcut("kalite"),
    zamaninda_teslim: olcut("zamaninda_teslim"),
  }),
  saglayici: z.object({ ...ortak, odeme: olcut("odeme") }),
} satisfies Record<Taraf, z.ZodType>;
