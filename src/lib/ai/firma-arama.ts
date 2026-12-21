import { z } from "zod";
import { metniSadelestir } from "@/lib/gonderi/filtre";

export const EN_UZUN_TARIF = 200;
export const URETICI_BUL = "/uretici-bul";

/** "Üretici bul" aramasının metni; adres çubuğundan gelir. */
export const tarifSemasi = z
  .string({ error: "Aradığınız ürünü tek bir metin olarak yazın." })
  .max(EN_UZUN_TARIF, `En fazla ${EN_UZUN_TARIF} karakter yazın.`)
  .transform((metin) => metniSadelestir(metin, EN_UZUN_TARIF))
  .pipe(z.string().min(3, "Aradığınız ürünü en az 3 harfle yazın."));

export const ureticiBulAdresi = (tarif: string) =>
  `${URETICI_BUL}?${new URLSearchParams({ ara: tarif })}`;
