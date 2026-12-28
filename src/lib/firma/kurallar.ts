import type { Database } from "@/lib/supabase/veritabani";

type Gorunurluk = Database["public"]["Enums"]["gorunurluk"];

export const FIRMA_GOREMEZ =
  "Bu firma doğrulanmamış; yalnızca doğrulanmış firmalara açık talebi göremez. “Herkes” seçeneğini kullanın.";

/** Firma talebi görebilir mi? Veritabanındaki teklif_iste() ile aynı kuraldır. */
export function firmaGorebilir(gorunurluk: Gorunurluk, dogrulandi: boolean): boolean {
  return gorunurluk === "herkes" || dogrulandi;
}

/** teklif_iste() hata kodunun kullanıcıya gösterilen iletisi; tanınmayan kodda null. */
export function teklifIstegiHatasi(kod: string): string | null {
  if (kod === "42501") return "Bu firmadan şu anda teklif istenemiyor.";
  if (kod === "TI001") return "Talep kapanmış ya da firma bu tür talebe teklif veremiyor.";
  if (kod === "TI002") return FIRMA_GOREMEZ;
  return null;
}
