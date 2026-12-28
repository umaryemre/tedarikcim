import { Archivo } from "next/font/google";

/** Sitenin tek yazı tipi. Türkçe harfler `latin-ext` alt kümesindedir. */
export const yaziTipi = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
});
