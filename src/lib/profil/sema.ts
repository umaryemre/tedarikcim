import { z } from "zod";
import { KAPORA_ORANLARI } from "@/lib/etiketler";
import { adSoyadSemasi, rollerSemasi } from "@/lib/kimlik/sema";
import { ILLER } from "./iller";

/** Üretim yetenekleri. Aramada aynı sözcük kullanılsın diye liste sabittir. */
export const YETENEKLER = [
  "Seri üretim",
  "Özel tasarım",
  "Hızlı numune",
  "Kısa teslim süresi",
  "Kalıp yapımı",
  "Özel etiket",
  "Baskı ve nakış",
  "Paketleme",
  "Kalite belgeli",
  "İhracat deneyimi",
  "Depodan sevkiyat",
] as const;

const bosIseNull = (deger: string) => (deger === "" ? null : deger);

export const kisiselSemasi = z.object({
  ad_soyad: adSoyadSemasi,
  telefon: z
    .string()
    .trim()
    .regex(/^$|^\+?[0-9 ]{10,16}$/, "Telefonu 0532 111 22 33 biçiminde yazın.")
    .default("")
    .transform(bosIseNull),
});

export const rolSemasi = z.object({ roller: rollerSemasi });

export const firmaSemasi = z.object({
  ad: z
    .string({ error: "Firma adını yazın." })
    .trim()
    .min(1, "Firma adını yazın.")
    .min(2, "Firma adı en az 2 karakter olmalı.")
    .max(160, "Firma adı en fazla 160 karakter olabilir."),
  sehir: z.enum(ILLER, { error: "Listeden bir şehir seçin." }),
  ilce: z.string().trim().max(60, "İlçe en fazla 60 karakter olabilir.").default("").transform(bosIseNull),
  aciklama: z
    .string()
    // Formlar satır sonunu iki karakterle gönderir; uzunluk veritabanıyla aynı sayılsın.
    .transform((deger) => deger.replace(/\r\n/g, "\n").trim())
    .pipe(z.string().max(2000, "Tanıtım en fazla 2000 karakter olabilir."))
    .default("")
    .transform(bosIseNull),
});

export const ureticiFirmaSemasi = firmaSemasi.extend({
  kapora_orani: z
    .enum(KAPORA_ORANLARI.map(String), { error: "Kapora oranını seçin." })
    .transform(Number),
  yetenekler: z
    .array(z.enum(YETENEKLER, { error: "Yetenekleri listeden seçin." }))
    .max(YETENEKLER.length, "Aynı yetenek birden fazla seçilemez.")
    .default([]),
});
