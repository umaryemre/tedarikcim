import { z } from "zod";
import { EN_AZ_GEREKCE, EN_COK_ACIKLAMA } from "@/lib/anlasma/kurallar";
import { aramaMetni } from "@/lib/gonderi/filtre";
import { cokSatir } from "@/lib/gonderi/sema";

export const GEREKCE_KISA = `Gerekçe en az ${EN_AZ_GEREKCE} karakter olmalı; ilgili kişi kararın nedenini anlamalı.`;

const gerekce = z
  .string()
  .default("")
  .transform(cokSatir)
  .pipe(
    z
      .string()
      .min(EN_AZ_GEREKCE, GEREKCE_KISA)
      .max(EN_COK_ACIKLAMA, `Gerekçe en fazla ${EN_COK_ACIKLAMA} karakter olabilir.`),
  );

export const ilanKarariSemasi = z
  .object({
    gonderi_id: z.uuid(),
    karar: z.enum(["kaldir", "yersiz"], { error: "Bir karar seçin." }),
    /** Ekranda görülen en yeni şikâyetin zamanı; sonradan gelen şikâyet kapanmaz. */
    son: z.iso.datetime({ offset: true }).optional(),
    gerekce,
  })
  .refine(({ karar, son }) => karar === "kaldir" || son !== undefined, {
    path: ["karar"],
    error: "Bu ilanın bekleyen şikâyeti yok.",
  });

export const urunKaldirmaSemasi = z.object({ urun_id: z.guid(), gerekce });

export const askiSemasi = z.object({
  // Örnek verideki kimlikler md5 ile üretilir; uuid() sürüm hanesini de denetlerdi.
  kullanici_id: z.guid(),
  askida: z.enum(["1", "0"]).transform((deger) => deger === "1"),
  gerekce,
});

/** Kullanıcı listesinin adresteki filtresi; geçersiz değer yok sayılır. */
const kullaniciFiltresi = z.object({
  ara: z.string().transform(aramaMetni).catch(""),
  askida: z
    .literal("1")
    .transform(() => true)
    .catch(false),
});

export type KullaniciFiltresi = z.output<typeof kullaniciFiltresi>;

export function kullaniciFiltresiOku(parametreler: Record<string, unknown>): KullaniciFiltresi {
  return kullaniciFiltresi.parse(parametreler);
}

export function kullanicilarAdresi({ ara, askida }: KullaniciFiltresi, imlec?: string | null): string {
  const sorgu = new URLSearchParams({
    ...(ara && { ara }),
    ...(askida && { askida: "1" }),
    ...(imlec && { imlec }),
  }).toString();
  return `/yonetim/kullanicilar${sorgu && `?${sorgu}`}`;
}
