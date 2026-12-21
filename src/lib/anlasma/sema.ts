import { z } from "zod";
import { gunYaz } from "@/lib/bicim";
import { EN_BUYUK_DOSYA } from "@/lib/dogrulama/kurallar";
import { IZINLI_TURLER } from "@/lib/dogrulama/sema";
import { cokSatir } from "@/lib/gonderi/sema";
import { EN_AZ_GEREKCE, EN_COK_ACIKLAMA, EYLEMLER, gerekceGerekli } from "./kurallar";

/** `surum`: kullanıcının ekranda gördüğü anlaşmanın son değişiklik anı. */
const kimlik = {
  anlasma_id: z.uuid(),
  surum: z.iso.datetime({ offset: true }),
};

export const GEREKCE_KISA = `En az ${EN_AZ_GEREKCE} karakter yazın; karşı taraf nedenini anlamalı.`;

export const gecisSemasi = z
  .object({
    ...kimlik,
    // Kapora gönderimi ve itirazın kendi formu ve şeması vardır (belge isterler).
    eylem: z.enum(EYLEMLER).exclude(["kapora_gonder", "itiraz"]),
    aciklama: z
      .string()
      .default("")
      .transform(cokSatir)
      .pipe(z.string().max(EN_COK_ACIKLAMA, `En fazla ${EN_COK_ACIKLAMA} karakter yazabilirsiniz.`)),
  })
  .refine(({ eylem, aciklama }) => !gerekceGerekli(eylem) || aciklama.length >= EN_AZ_GEREKCE, {
    path: ["aciklama"],
    error: GEREKCE_KISA,
  });

export const kaporaSemasi = z.object({
  ...kimlik,
  // Anlaşmadan önceki tarihi veritabanı reddeder; anlaşma günü orada bellidir.
  gonderim_tarihi: z
    .string({ error: "Kaporayı gönderdiğiniz tarihi seçin." })
    .refine((deger) => z.iso.date().safeParse(deger).success, {
      error: "Kaporayı gönderdiğiniz tarihi gün, ay ve yıl olarak seçin.",
      abort: true,
    })
    .refine((deger) => deger <= gunYaz(new Date()), "Gönderim tarihi bugünden sonra olamaz."),
  // İçerik denetimi (ilk baytlar) sunucu işlemindedir. Seçilmeyen dosya boş gelir.
  dekont: z
    .file()
    .refine((dosya) => dosya.size <= EN_BUYUK_DOSYA, "Dosya en fazla 5 MB olabilir.")
    .refine(
      (dosya) => dosya.size === 0 || IZINLI_TURLER.includes(dosya.type),
      "Dosya PDF, JPG ya da PNG olmalı.",
    )
    .optional()
    .transform((dosya) => (dosya?.size ? dosya : null)),
});
