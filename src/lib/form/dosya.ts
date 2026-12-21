import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dosyaTuruBul } from "@/lib/dogrulama/kurallar";
import type { Database } from "@/lib/supabase/veritabani";
import { yonetimIstemcisi } from "@/lib/supabase/yonetim";
import { cokDeneme } from "@/lib/yetki/bekleme";
import { ALAN_HATASI, hatayiYaz, type Sonuc } from "./sonuc";

/**
 * Formdan gelen belgeyi özel depoya, kullanıcının oturumuyla yükler. Tür dosyanın
 * içeriğinden bulunur; yol sunucuda üretilir, kullanıcının dosya adı kullanılmaz.
 */
export async function belgeYukle(
  supabase: SupabaseClient<Database>,
  { depo, klasor, alan, dosya }: { depo: string; klasor: string; alan: string; dosya: File },
): Promise<{ yol: string } | { hata: Sonuc<never> }> {
  const baytlar = new Uint8Array(await dosya.arrayBuffer());
  const tur = dosyaTuruBul(baytlar);
  if (!tur) {
    const ileti = "Dosyanın içeriği PDF, JPG ya da PNG değil. Başka bir dosya seçin.";
    return { hata: { tamam: false, hata: ALAN_HATASI, alanHatalari: { [alan]: ileti } } };
  }
  const yol = `${klasor}/${randomUUID()}.${tur.uzanti}`;
  const { error } = await supabase.storage.from(depo).upload(yol, baytlar, { contentType: tur.mime });
  if (!error) return { yol };
  const sonuc = hatayiYaz(`${depo}-yukle`, error);
  // Klasör kullanıcının kendisinindir; depo yine de reddettiyse saatlik yükleme sınırı dolmuştur.
  return { hata: "status" in error && error.status === 403 ? cokDeneme(3600) : sonuc };
}

/** Kaydı yazılamayan belgeyi siler; kullanıcının silme yetkisi olmadığı için sunucu yoluyla. */
export async function belgeSil(depo: string, yol: string): Promise<void> {
  const { error } = await yonetimIstemcisi().storage.from(depo).remove([yol]);
  if (error) hatayiYaz(`${depo}-temizle`, error);
}
