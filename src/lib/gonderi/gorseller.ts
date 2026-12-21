import "server-only";
import { randomUUID } from "node:crypto";
import { cacheLife } from "next/cache";
import { dosyaTuruBul } from "@/lib/dogrulama/kurallar";
import { hatayiYaz } from "@/lib/form/sonuc";
import { yonetimIstemcisi } from "@/lib/supabase/yonetim";

const DEPO = "gonderi-gorselleri";
/** `urun-gorselleri` herkese açıktır; katalog görselleri oraya yüklenir. */
type GorselDeposu = typeof DEPO | "urun-gorselleri";

/**
 * İmzalı bağlantı 1 saat geçerlidir ve en fazla 50 dakika önbellekte kalır.
 * Adres bu sürede değişmediği için `next/image` aynı görseli yeniden küçültmez.
 */
async function imzala(yol: string): Promise<string> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 30 * 60, expire: 50 * 60 });
  const { data, error } = await yonetimIstemcisi().storage.from(DEPO).createSignedUrl(yol, 60 * 60);
  if (error) throw new Error("Görsel bağlantısı üretilemedi.", { cause: error });
  return data.signedUrl;
}

/**
 * Görselin adresi. Depo istemciye kapalı olduğu için sunucu yetkisiyle
 * imzalanır: `yol` yalnızca RLS altında okunan bir satırdan gelmelidir.
 * Bağlantı üretilemezse null döner; ilan görselsiz de okunabilir.
 */
export async function gorselAdresi(yol: string | undefined): Promise<string | null> {
  if (!yol) return null;
  try {
    return await imzala(yol);
  } catch (hata) {
    hatayiYaz("gorsel-adresi", hata);
    return null;
  }
}

/**
 * Görselleri içeriğini denetleyerek yükler ve yollarını döndürür. İçeriği JPG
 * ya da PNG olmayan dosya varsa hiçbirini yüklemez, null döner. Dosya adı
 * burada üretilir; kullanıcının verdiği ad kullanılmaz.
 */
export async function gorselleriYukle(
  kullaniciId: string,
  dosyalar: readonly File[],
  depoAdi: GorselDeposu = DEPO,
): Promise<string[] | null> {
  const hazir = await Promise.all(
    dosyalar.map(async (dosya) => {
      const baytlar = new Uint8Array(await dosya.arrayBuffer());
      return { baytlar, tur: dosyaTuruBul(baytlar) };
    }),
  );
  const yuklenecek = hazir.flatMap(({ baytlar, tur }) =>
    tur && tur.uzanti !== "pdf"
      ? [{ baytlar, mime: tur.mime, yol: `${kullaniciId}/${randomUUID()}.${tur.uzanti}` }]
      : [],
  );
  if (yuklenecek.length !== dosyalar.length) return null;

  const depo = yonetimIstemcisi().storage.from(depoAdi);
  const sonuclar = await Promise.all(
    yuklenecek.map(({ yol, baytlar, mime }) => depo.upload(yol, baytlar, { contentType: mime })),
  );
  const yollar = yuklenecek.map(({ yol }) => yol);
  const hatali = sonuclar.find(({ error }) => error);
  if (hatali) {
    await gorselleriSil(yollar, depoAdi);
    throw new Error("Görsel yüklenemedi.", { cause: hatali.error });
  }
  return yollar;
}

/** Kayıttan çıkarılan ya da kaydı tamamlanmayan görsellerin dosyalarını siler. */
export async function gorselleriSil(
  yollar: readonly string[],
  depoAdi: GorselDeposu = DEPO,
): Promise<void> {
  if (yollar.length === 0) return;
  const { error } = await yonetimIstemcisi().storage.from(depoAdi).remove([...yollar]);
  if (error) hatayiYaz("gorsel-temizle", error);
}
