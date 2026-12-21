import { z } from "zod";
import { EN_BUYUK_DOSYA, vergiNoGecerli } from "./kurallar";

export const IZINLI_TURLER = ["application/pdf", "image/jpeg", "image/png"];

export const basvuruSemasi = z.object({
  vergi_no: z
    .string({ error: "Vergi numaranızı yazın." })
    .transform((deger) => deger.replace(/\s/g, ""))
    .pipe(
      z
        .string()
        .min(1, "Vergi numaranızı yazın.")
        .regex(/^\d{10,11}$/, "Vergi numarası 10, T.C. kimlik numarası 11 rakamdan oluşur.")
        .refine(vergiNoGecerli, "Bu numara geçerli değil. Vergi levhanızdaki numarayla karşılaştırın."),
    ),
  vergi_dairesi: z
    .string({ error: "Vergi dairenizi yazın." })
    .trim()
    .min(2, "Vergi dairenizi yazın.")
    .max(80, "Vergi dairesi en fazla 80 karakter olabilir."),
  // İçerik denetimi (ilk baytlar) sunucu işlemindedir.
  levha: z
    .file({ error: "Vergi levhanızı seçin." })
    .refine((dosya) => dosya.size > 0, "Vergi levhanızı seçin.")
    .refine((dosya) => dosya.size <= EN_BUYUK_DOSYA, "Dosya en fazla 5 MB olabilir.")
    .refine(
      (dosya) => dosya.size === 0 || IZINLI_TURLER.includes(dosya.type),
      "Dosya PDF, JPG ya da PNG olmalı.",
    ),
});

export const onaySemasi = z.object({ basvuru_id: z.uuid() });

export const retSemasi = onaySemasi.extend({
  ret_gerekcesi: z
    .string({ error: "Ret gerekçesini yazın." })
    .transform((deger) => deger.replace(/\r\n/g, "\n").trim())
    .pipe(
      z
        .string()
        .min(10, "Gerekçe en az 10 karakter olmalı; başvuran neyi düzelteceğini anlamalı.")
        .max(1000, "Gerekçe en fazla 1000 karakter olabilir."),
    ),
});
