import { z } from "zod";
import { EN_AZ_GEREKCE, EN_COK_ACIKLAMA } from "@/lib/anlasma/kurallar";
import { EN_BUYUK_DOSYA } from "@/lib/dogrulama/kurallar";
import { IZINLI_TURLER } from "@/lib/dogrulama/sema";
import { cokSatir } from "@/lib/gonderi/sema";
import { NEDENLER, SONUCLAR } from "./kurallar";

export const ACIKLAMA_KISA = `En az ${EN_AZ_GEREKCE} karakter yazın; yönetici olanı anlayabilmeli.`;
export const GEREKCE_KISA = `En az ${EN_AZ_GEREKCE} karakter yazın; iki taraf da kararın nedenini görür.`;

const metin = (kisa: string) =>
  z
    .string()
    .default("")
    .transform(cokSatir)
    .pipe(
      z
        .string()
        .min(EN_AZ_GEREKCE, kisa)
        .max(EN_COK_ACIKLAMA, `En fazla ${EN_COK_ACIKLAMA} karakter yazabilirsiniz.`),
    );

// İçerik denetimi (ilk baytlar) sunucu işlemindedir. Seçilmeyen dosya boş gelir.
const ek = z
  .file()
  .refine((dosya) => dosya.size <= EN_BUYUK_DOSYA, "Dosya en fazla 5 MB olabilir.")
  .refine(
    (dosya) => dosya.size === 0 || IZINLI_TURLER.includes(dosya.type),
    "Dosya PDF, JPG ya da PNG olmalı.",
  )
  .optional()
  .transform((dosya) => (dosya?.size ? dosya : null));

export const itirazSemasi = z.object({
  anlasma_id: z.uuid(),
  surum: z.iso.datetime({ offset: true }),
  neden: z.enum(NEDENLER, { error: "İtirazın nedenini seçin." }),
  aciklama: metin(ACIKLAMA_KISA),
  ek,
});

export const yanitSemasi = z.object({
  itiraz_id: z.uuid(),
  yanit: metin(ACIKLAMA_KISA),
  ek,
});

export const kararSemasi = z.object({
  itiraz_id: z.uuid(),
  sonuc: z.enum(SONUCLAR, { error: "Bir karar seçin." }),
  gerekce: metin(GEREKCE_KISA),
});
