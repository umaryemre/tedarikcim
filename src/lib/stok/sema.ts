import { z } from "zod";
import { paraYaz } from "@/lib/bicim";
import { adetAlani, cokSatir, gorsellerAlani, tekSatir } from "@/lib/gonderi/sema";
import {
  BIRIMLER,
  EN_COK_KADEME,
  EN_COK_STOK,
  EN_YUKSEK_FIYAT,
  kademeHatalari,
} from "./kurallar";

/** Formda birden fazla değer taşıyan alanlar. */
export const COKLU_ALANLAR = ["gorseller", "kalan_gorsel", "kademe_adet", "kademe_fiyat"];

/** Para alanı: "42", "42,5" ve "1.250,00" kabul edilir; kuruşa çevrilir. */
export const paraAlani = (
  bos: string,
  { ad = "Birim fiyat", bicim = "Fiyatı 42,50 biçiminde yazın.", enCok = EN_YUKSEK_FIYAT } = {},
) =>
  z
    .string({ error: bos })
    .transform((deger) => deger.replace(/[\s₺]/g, ""))
    .pipe(
      z
        .string()
        .min(1, bos)
        .regex(/^(\d{1,12}|\d{1,3}(\.\d{3}){1,3})(,\d{1,2})?$/, bicim),
    )
    .transform((deger) => {
      const [lira, kurus = ""] = deger.replaceAll(".", "").split(",");
      return Number(lira) * 100 + Number(kurus.padEnd(2, "0"));
    })
    .pipe(z.number().max(enCok, `${ad} en fazla ${paraYaz(enCok)} olabilir.`));

export const birimFiyatAlani = paraAlani("Birim fiyat yazın.").refine(
  (kurus) => kurus > 0,
  "Birim fiyat sıfırdan büyük olmalı.",
);

const alanlar = {
  ad: z
    .string({ error: "Ürün adını yazın." })
    .transform(tekSatir)
    .pipe(
      z
        .string()
        .min(1, "Ürün adını yazın.")
        .min(3, "Ürün adı en az 3 karakter olmalı.")
        .max(160, "Ürün adı en fazla 160 karakter olabilir."),
    ),
  aciklama: z
    .string()
    .default("")
    .transform(cokSatir)
    .pipe(z.string().max(3000, "Açıklama en fazla 3000 karakter olabilir.")),
  kategori_id: z.uuid({ error: "Listeden bir kategori seçin." }),
  birim: z.enum(BIRIMLER, { error: "Listeden bir birim seçin." }),
  stok_adedi: adetAlani("Stok adedini yazın.", { ad: "Stok adedi", enAz: 0, enCok: EN_COK_STOK }),
  // İlk satır en az sipariş adedi ve onun fiyatıdır.
  kademe_adet: z
    .array(adetAlani("Adet yazın.", { enCok: EN_COK_STOK }))
    .min(1, "En az sipariş adedini yazın.")
    .max(EN_COK_KADEME, `En fazla ${EN_COK_KADEME} fiyat kademesi ekleyebilirsiniz.`),
  kademe_fiyat: z.array(birimFiyatAlani).min(1, "Birim fiyat yazın.").max(EN_COK_KADEME),
  gorseller: gorsellerAlani(1),
};

type KademeSutunlari = { kademe_adet: number[]; kademe_fiyat: number[] };

/** Sütun sütun gelen kademe alanlarını satırlara çevirir. */
function toparla<T extends KademeSutunlari>({ kademe_adet, kademe_fiyat, ...kalan }: T) {
  return {
    ...kalan,
    kademeler: kademe_adet.map((en_az_adet, sira) => ({
      en_az_adet,
      birim_fiyat_kurus: kademe_fiyat[sira],
    })),
  };
}

function kademeleriDenetle(veri: KademeSutunlari, baglam: z.RefinementCtx) {
  if (veri.kademe_adet.length !== veri.kademe_fiyat.length) {
    baglam.addIssue({
      code: "custom",
      path: ["kademe_adet"],
      message: "Fiyat kademeleri eksik geldi. Sayfayı yenileyin.",
    });
    return;
  }
  for (const { sira, alan, ileti } of kademeHatalari(toparla(veri).kademeler)) {
    baglam.addIssue({ code: "custom", path: [`kademe_${alan}`, sira], message: ileti });
  }
}

export const yeniUrunSemasi = z.object(alanlar).superRefine(kademeleriDenetle).transform(toparla);

export const urunDuzenlemeSemasi = z
  .object({
    ...alanlar,
    urun_id: z.uuid(),
    // Görseli kalan üründe ürünün kendi kimliği gelir.
    kalan_gorsel: z.array(z.uuid()).max(1).default([]),
  })
  .superRefine(kademeleriDenetle)
  .refine(({ gorseller, kalan_gorsel }) => gorseller.length + kalan_gorsel.length <= 1, {
    path: ["gorseller"],
    error: "En fazla 1 görsel ekleyebilirsiniz.",
  })
  .transform(toparla);

export const urunDurumuSemasi = z.object({
  urun_id: z.uuid(),
  aktif: z.enum(["evet", "hayir"]).transform((deger) => deger === "evet"),
});
