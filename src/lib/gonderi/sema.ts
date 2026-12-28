import { z } from "zod";
import { gunYaz, sayiYaz } from "@/lib/bicim";
import { EN_BUYUK_DOSYA } from "@/lib/dogrulama/kurallar";
import { ILLER } from "@/lib/profil/iller";
import {
  EN_BUYUK_GORSEL_TOPLAMI,
  EN_COK_GORSEL,
  EN_COK_PARCA,
  GORSEL_TURLERI,
} from "./kurallar";

/** Formda birden fazla değer taşıyan alanlar. */
export const COKLU_ALANLAR = [
  "gorseller",
  "kalan_gorsel",
  "parca_id",
  "parca_ad",
  "parca_adet",
  "parca_aciklama",
];

export const GECMIS_TARIH = "Hedef teslim tarihi bugünden önce olamaz.";

export const tekSatir = (deger: string) => deger.replace(/\s+/g, " ").trim();
// Formlar satır sonunu iki karakterle gönderir; uzunluk veritabanıyla aynı sayılsın.
export const cokSatir = (deger: string) => deger.replace(/\r\n/g, "\n").trim();

/** Adet alanı; "3000" ve "3.000" kabul edilir. */
export const adetAlani = (bos: string, { ad = "Adet", enAz = 1, enCok = 100_000_000 } = {}) =>
  z
    .string({ error: bos })
    .transform((deger) => deger.replace(/\s/g, ""))
    .pipe(
      z
        .string()
        .min(1, bos)
        .regex(/^(\d+|\d{1,3}(\.\d{3})+)$/, "Adedi yalnızca rakamla yazın. Örnek: 3000"),
    )
    .transform((deger) => Number(deger.replaceAll(".", "")))
    .pipe(
      z
        .number()
        .min(enAz, `${ad} en az ${sayiYaz(enAz)} olmalı.`)
        .max(enCok, `${ad} en fazla ${sayiYaz(enCok)} olabilir.`),
    );

/**
 * Görsel alanı. İçerik denetimi (ilk baytlar) sunucu işlemindedir. Boş dosya
 * alanı bir adet boş dosya gönderir; o elenir.
 */
export const gorsellerAlani = (enCok: number) =>
  z
    .array(z.file({ error: "Görselleri yeniden seçin." }))
    .default([])
    .transform((dosyalar) => dosyalar.filter((dosya) => dosya.size > 0))
    .pipe(
      z
        .array(
          z
            .file()
            .refine((dosya) => dosya.size <= EN_BUYUK_DOSYA, "Her görsel en fazla 5 MB olabilir.")
            .refine((dosya) => GORSEL_TURLERI.includes(dosya.type), "Görseller JPG ya da PNG olmalı."),
        )
        .max(enCok, `En fazla ${enCok} görsel ekleyebilirsiniz.`)
        .refine(
          (dosyalar) =>
            dosyalar.reduce((toplam, dosya) => toplam + dosya.size, 0) <= EN_BUYUK_GORSEL_TOPLAMI,
          "Görsellerin toplamı en fazla 5 MB olabilir. Birini çıkarıp yeniden deneyin.",
        ),
    );

const tarih = z
  .string()
  .trim()
  .default("")
  .refine(
    (deger) => deger === "" || (z.iso.date().safeParse(deger).success && deger < "2100"),
    "Tarihi gün, ay ve yıl olarak seçin.",
  )
  .transform((deger) => (deger === "" ? null : deger));

const ortakAlanlar = {
  baslik: z
    .string({ error: "Başlık yazın." })
    .transform(tekSatir)
    .pipe(
      z
        .string()
        .min(1, "Başlık yazın.")
        .min(5, "Başlık en az 5 karakter olmalı.")
        .max(160, "Başlık en fazla 160 karakter olabilir."),
    ),
  aciklama: z
    .string({ error: "Açıklama yazın." })
    .transform(cokSatir)
    .pipe(
      z
        .string()
        .min(1, "Açıklama yazın.")
        .min(10, "Açıklama en az 10 karakter olmalı.")
        .max(5000, "Açıklama en fazla 5000 karakter olabilir."),
    ),
  kategori_id: z.uuid({ error: "Listeden bir kategori seçin." }),
  adet: adetAlani("Adet yazın."),
  sehir: z.enum(ILLER, { error: "Listeden bir şehir seçin." }),
  gorunurluk: z.enum(["herkes", "dogrulanmis"], { error: "İlanı kimlerin göreceğini seçin." }),
  gorseller: gorsellerAlani(EN_COK_GORSEL),
  parca_id: z.array(z.union([z.literal(""), z.uuid()])).max(EN_COK_PARCA).default([]),
  parca_ad: z
    .array(
      z
        .string()
        .transform(tekSatir)
        .pipe(
          z
            .string()
            .min(1, "Parça adını yazın.")
            .min(2, "Parça adı en az 2 karakter olmalı.")
            .max(120, "Parça adı en fazla 120 karakter olabilir."),
        ),
    )
    .max(EN_COK_PARCA, `En fazla ${EN_COK_PARCA} parça ekleyebilirsiniz.`)
    .default([]),
  parca_adet: z.array(adetAlani("Parça adedini yazın.")).max(EN_COK_PARCA).default([]),
  parca_aciklama: z
    .array(
      z
        .string()
        .transform(cokSatir)
        .pipe(z.string().max(1000, "Parça açıklaması en fazla 1000 karakter olabilir.")),
    )
    .max(EN_COK_PARCA)
    .default([]),
};

type ParcaSutunlari = {
  parca_id: string[];
  parca_ad: string[];
  parca_adet: number[];
  parca_aciklama: string[];
};

/** Sütun sütun gelen parça alanlarını satırlara çevirir. */
function toparla<T extends ParcaSutunlari>(veri: T) {
  const { parca_id, parca_ad, parca_adet, parca_aciklama, ...kalan } = veri;
  return {
    ...kalan,
    parcalar: parca_ad.map((ad, sira) => ({
      ...(parca_id[sira] ? { id: parca_id[sira] } : {}),
      ad,
      adet: parca_adet[sira],
      aciklama: parca_aciklama[sira] || null,
    })),
  };
}

const sutunlarEsit = (veri: ParcaSutunlari) =>
  [veri.parca_id, veri.parca_adet, veri.parca_aciklama].every(
    ({ length }) => length === veri.parca_ad.length,
  );
const SUTUN_HATASI = { path: ["parca_ad"], error: "Parça listesi eksik geldi. Sayfayı yenileyin." };

export const yeniGonderiSemasi = z
  .object({
    ...ortakAlanlar,
    /** Firma sayfasından gelindiyse talep yayınlanınca bu firmadan teklif istenir. */
    firma_id: z.uuid().optional(),
    tur: z.enum(["uretim_talebi", "toptan_alim", "stok_ilani"], { error: "İlan türünü seçin." }),
    son_tarih: tarih.refine((deger) => deger === null || deger >= gunYaz(new Date()), GECMIS_TARIH),
  })
  .refine(sutunlarEsit, SUTUN_HATASI)
  .transform(toparla);

/** Geçmiş tarih burada geçer; tarih değiştirildiyse sunucu işlemi denetler. */
export const gonderiDuzenlemeSemasi = z
  .object({
    ...ortakAlanlar,
    gonderi_id: z.uuid(),
    son_tarih: tarih,
    kalan_gorsel: z.array(z.uuid()).max(EN_COK_GORSEL).default([]),
  })
  .refine(sutunlarEsit, SUTUN_HATASI)
  .refine(({ gorseller, kalan_gorsel }) => gorseller.length + kalan_gorsel.length <= EN_COK_GORSEL, {
    path: ["gorseller"],
    error: `En fazla ${EN_COK_GORSEL} görsel ekleyebilirsiniz.`,
  })
  .transform(toparla);

export const gonderiDurumuSemasi = z.object({
  gonderi_id: z.uuid(),
  durum: z.enum(["yayinda", "kapandi"]),
});
