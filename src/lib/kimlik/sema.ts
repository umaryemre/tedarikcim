import { z } from "zod";

const eposta = z
  .string({ error: "E-posta adresinizi yazın." })
  .trim()
  .toLowerCase()
  .min(1, "E-posta adresinizi yazın.")
  .max(254, "E-posta adresi en fazla 254 karakter olabilir.")
  .pipe(z.email("E-posta adresini ad@firma.com biçiminde yazın."));

const yeniParola = z
  .string({ error: "Bir parola yazın." })
  .min(8, "Parola en az 8 karakter olmalı.")
  // Auth sunucusu parolanın ilk 72 baytını kullanır.
  .refine((deger) => new TextEncoder().encode(deger).length <= 72, "Parola çok uzun; daha kısa bir parola yazın.");

/** Kullanıcının kendine seçebildiği roller. Yönetici arayüzden alınamaz. */
export const SECILEBILIR_ROLLER = ["alici", "uretici", "toptanci"] as const;

export const rollerSemasi = z
  .array(z.enum(SECILEBILIR_ROLLER, { error: "Listedeki hesap türlerinden seçin." }), {
    error: "En az bir hesap türü seçin.",
  })
  .min(1, "En az bir hesap türü seçin.")
  .max(3, "En fazla üç hesap türü seçilebilir.")
  .transform((roller) => [...new Set(roller)]);

export const adSoyadSemasi = z
  .string({ error: "Adınızı ve soyadınızı yazın." })
  .trim()
  .min(2, "Adınızı ve soyadınızı yazın.")
  .max(120, "Ad soyad en fazla 120 karakter olabilir.");

export const kayitSemasi = z.object({
  ad_soyad: adSoyadSemasi,
  eposta,
  parola: yeniParola,
  roller: rollerSemasi,
});

export const girisSemasi = z.object({
  eposta,
  parola: z
    .string({ error: "Parolanızı yazın." })
    .min(1, "Parolanızı yazın.")
    .max(200, "Parola en fazla 200 karakter olabilir."),
  donus: z.string().max(500).optional(),
});

export const parolaIstegiSemasi = z.object({ eposta });

export const yeniParolaSemasi = z
  .object({ parola: yeniParola, parola_tekrar: z.string({ error: "Parolayı yeniden yazın." }) })
  .refine(({ parola, parola_tekrar }) => parola === parola_tekrar, {
    path: ["parola_tekrar"],
    message: "İki parola aynı değil.",
  });

export const onaySemasi = z.object({
  token_hash: z.string().regex(/^[A-Za-z0-9_-]{16,256}$/),
  type: z.enum(["email", "recovery"]),
});
