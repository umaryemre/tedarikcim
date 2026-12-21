import { z } from "zod";
import { EN_COK_PARCA } from "@/lib/gonderi/kurallar";

/** Tarayıcı ile sunucunun ortak kullandığı şemalar: istek, sonuç ve akış olayları. */

export const EN_COK_SORU = 5;

const aciklama = z
  .string({ error: "Önce açıklama alanına ürününüzü yazın." })
  .trim()
  .min(10, "Önce açıklama alanına ürününüzü en az 10 karakterle yazın.")
  .max(5000, "Açıklama en fazla 5000 karakter olabilir.");

export const talepIstegiSemasi = z.object({ aciklama });
export type TalepIstegi = z.infer<typeof talepIstegiSemasi>;

export const parcaIstegiSemasi = z.object({
  baslik: z.string().trim().max(160, "Başlık en fazla 160 karakter olabilir."),
  aciklama,
  /** Yazılmadıysa null: parça adetleri tek ürün için hesaplanır. */
  adet: z.number().int().min(1).max(100_000_000).nullable(),
});
export type ParcaIstegi = z.infer<typeof parcaIstegiSemasi>;

export const talepOnerisiSemasi = z.object({
  urun: z.string().max(160).nullable(),
  olcu: z.string().max(200).nullable(),
  malzeme: z.string().max(200).nullable(),
  adet: z.number().int().min(1).max(100_000_000).nullable(),
  teslim_tarihi: z.iso.date().nullable(),
  sorular: z.array(z.string().max(200)).max(EN_COK_SORU),
});
export type TalepOnerisi = z.infer<typeof talepOnerisiSemasi>;

export const parcaOnerisiSemasi = z.object({
  parcalar: z
    .array(
      z.object({
        ad: z.string().min(2).max(120),
        malzeme: z.string().max(120).nullable(),
        uretim_yontemi: z.string().max(120).nullable(),
        adet: z.number().int().min(1).max(100_000_000),
      }),
    )
    .min(1)
    .max(EN_COK_PARCA),
});
export type ParcaOnerisi = z.infer<typeof parcaOnerisiSemasi>;

/** Yanıt satır satır JSON olarak akar; her satır bu olaylardan biridir. */
export const olaySemasi = <T extends z.ZodType>(veri: T) =>
  z.discriminatedUnion("tur", [
    /** Şimdiye kadar tamamlanan satırların tümü; yarım sözcük içermez. */
    z.object({ tur: z.literal("ilerleme"), satirlar: z.array(z.string()) }),
    z.object({ tur: z.literal("sonuc"), veri, kalan: z.number() }),
    z.object({ tur: z.literal("hata"), hata: z.string() }),
  ]);

export type Olay<T> =
  | { tur: "ilerleme"; satirlar: string[] }
  | { tur: "sonuc"; veri: T; kalan: number }
  | { tur: "hata"; hata: string };

export const hataYanitiSemasi = z.object({ hata: z.string(), kotaDoldu: z.boolean().optional() });

export const AI_KAPALI = "Yapay zekâ önerisi şu anda kapalı. Formu elle doldurup ilanınızı yayınlayabilirsiniz.";
export const AI_HATASI = "Öneri şu anda alınamadı. Yeniden deneyebilir ya da formu elle doldurabilirsiniz.";
export const KOTA_DOLDU =
  "Bugünkü öneri hakkınız doldu. Hakkınız gece yarısı yenilenir; formu elle doldurmaya devam edebilirsiniz.";
