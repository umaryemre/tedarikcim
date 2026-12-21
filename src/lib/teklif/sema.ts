import { z } from "zod";
import { gunYaz } from "@/lib/bicim";
import { adetAlani, cokSatir } from "@/lib/gonderi/sema";
import { birimFiyatAlani, paraAlani } from "@/lib/stok/sema";
import {
  EN_COK_NOT,
  EN_COK_RET_NEDENI,
  EN_COK_SURE,
  EN_UZUN_GECERLILIK,
  EN_YUKSEK_EK_UCRET,
  gunEkle,
} from "./kurallar";

/** Kapsam alanında "talebin tamamı" seçeneği; diğer değerler parça kimliğidir. */
export const TAMAMI_DEGERI = "tamami";

/** Boş bırakılan ücret null olur ve ekranda "belirtilmedi" diye görünür. */
const istegeBagliUcret = (ad: string) =>
  z
    .string()
    .default("")
    .transform((deger) => deger.trim() || null)
    .pipe(
      paraAlani("Tutar yazın.", {
        ad,
        bicim: "Tutarı 1.250,00 biçiminde yazın.",
        enCok: EN_YUKSEK_EK_UCRET,
      }).nullable(),
    );

/** Canlı toplam hesabı da bu alanları kullanır. */
export const maliyetAlanlari = {
  birim_fiyat: birimFiyatAlani,
  kalip_maliyeti: istegeBagliUcret("Kalıp maliyeti"),
  numune_ucreti: istegeBagliUcret("Numune ücreti"),
};

const alanlar = {
  ...maliyetAlanlari,
  en_az_adet: adetAlani("En az adedi yazın.", { ad: "En az adet" }),
  sure_gun: z
    .string({ error: "Teslim süresini yazın." })
    .trim()
    .min(1, "Teslim süresini yazın.")
    .regex(/^\d{1,6}$/, "Süreyi gün olarak, rakamla yazın. Örnek: 21")
    .transform(Number)
    .pipe(
      z
        .number()
        .min(1, "Teslim süresi en az 1 gün olmalı.")
        .max(EN_COK_SURE, `Teslim süresi en fazla ${EN_COK_SURE} gün olabilir.`),
    ),
  numune: z
    .enum(["var", "yok"], { error: "Numune gönderip göndermeyeceğinizi seçin." })
    .transform((deger) => deger === "var"),
  gecerlilik_tarihi: z
    .string({ error: "Geçerlilik tarihini seçin." })
    .refine((deger) => z.iso.date().safeParse(deger).success, {
      error: "Geçerlilik tarihini gün, ay ve yıl olarak seçin.",
      abort: true,
    })
    .refine((deger) => deger >= gunYaz(new Date()), {
      error: "Geçerlilik tarihi bugünden önce olamaz.",
      abort: true,
    })
    .refine(
      (deger) => deger <= gunEkle(gunYaz(new Date()), EN_UZUN_GECERLILIK),
      `Geçerlilik tarihi en fazla ${EN_UZUN_GECERLILIK} gün sonrası olabilir.`,
    ),
  not_metni: z
    .string()
    .default("")
    .transform(cokSatir)
    .pipe(z.string().max(EN_COK_NOT, `Not en fazla ${EN_COK_NOT} karakter olabilir.`))
    .transform((deger) => deger || null),
};

type FormSatiri = z.output<z.ZodObject<typeof alanlar>>;

/** Form alanlarını tablo sütunlarına çevirir; numune yoksa ücreti yazılmaz. */
function toparla<T extends FormSatiri>({
  birim_fiyat,
  kalip_maliyeti,
  numune_ucreti,
  en_az_adet,
  sure_gun,
  numune,
  gecerlilik_tarihi,
  not_metni,
  ...kalan
}: T) {
  return {
    ...kalan,
    sutunlar: {
      birim_fiyat_kurus: birim_fiyat,
      kalip_maliyeti_kurus: kalip_maliyeti,
      numune_ucreti_kurus: numune ? numune_ucreti : null,
      en_az_adet,
      sure_gun,
      numune,
      gecerlilik_tarihi,
      not_metni,
    },
  };
}

const KAPSAM_SECIN = "Neye teklif verdiğinizi seçin.";

export const yeniTeklifSemasi = z
  .object({
    ...alanlar,
    gonderi_id: z.uuid(),
    kapsam: z
      .string({ error: KAPSAM_SECIN })
      .transform((deger) => (deger === TAMAMI_DEGERI ? null : deger))
      .pipe(z.uuid({ error: KAPSAM_SECIN }).nullable()),
  })
  .transform(toparla);

export const teklifDuzenlemeSemasi = z
  .object({ ...alanlar, teklif_id: z.uuid() })
  .transform(toparla);

export const teklifSemasi = z.object({ teklif_id: z.uuid() });

/** `surum`: alıcının ekranda gördüğü teklifin son değişiklik anı. */
export const kabulSemasi = z.object({
  teklif_id: z.uuid(),
  surum: z.iso.datetime({ offset: true }),
});

export const retSemasi = z.object({
  teklif_id: z.uuid(),
  ret_nedeni: z
    .string()
    .default("")
    .transform(cokSatir)
    .pipe(z.string().max(EN_COK_RET_NEDENI, `Ret nedeni en fazla ${EN_COK_RET_NEDENI} karakter olabilir.`)),
});
