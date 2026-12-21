import type { z } from "zod";
import { yazmaSiniri } from "@/lib/yetki/bekleme";

export type AlanHatalari = Record<string, string>;

/** Sunucu işlemlerinin ortak dönüş biçimi (docs/SOZLESME.md → Ortak davranış). */
export type Sonuc<T = string> =
  | { tamam: true; veri: T }
  | { tamam: false; hata: string; alanHatalari?: AlanHatalari };

export const GENEL_HATA = "İşlem tamamlanamadı. Biraz sonra yeniden deneyin.";
export const ALAN_HATASI = "Formda düzeltilmesi gereken alanlar var.";
export const ASKIDA = "Hesabınız askıda olduğu için bu işlemi yapamazsınız. Gerekçe sayfanın üstünde yazar; görünmüyorsa sayfayı yenileyin.";
/** Askıdaki hesabın yazmasını reddeden veritabanı tetikleyicisinin hata kodu. */
export const ASKIDA_KODU = "AH001";
export const BAGLANTI_YOK =
  "Sunucuya ulaşılamadı. Bağlantınızı denetleyip yeniden gönderin; yazdıklarınız duruyor.";
export const OTURUM_YOK = "Oturumunuz kapanmış. Yeniden giriş yapıp tekrar deneyin.";

/**
 * Zod hatasını alan başına tek iletiye indirir. Dizi alanında satırın iletisi
 * ayrıca `alan.sıra` anahtarıyla da yazılır (ör. `parca_ad.1`).
 */
export function alanHatalari(hata: z.ZodError): AlanHatalari {
  const sonuc: AlanHatalari = {};
  for (const { path, message } of hata.issues) {
    const alan = String(path[0] ?? "");
    for (const anahtar of [alan, path.join(".")]) {
      if (alan && !(anahtar in sonuc)) sonuc[anahtar] = message;
    }
  }
  return sonuc;
}

export function alanHatasi(hata: z.ZodError): Sonuc<never> {
  return { tamam: false, hata: ALAN_HATASI, alanHatalari: alanHatalari(hata) };
}

/** FormData'yı şemanın okuyacağı nesneye çevirir; `coklu` alanlar dizi olur. */
export function formVerisi(form: FormData, coklu: readonly string[] = []) {
  const sonuc: Record<string, FormDataEntryValue | FormDataEntryValue[]> = {};
  for (const ad of new Set(form.keys())) {
    if (!ad.startsWith("$ACTION") && !coklu.includes(ad)) sonuc[ad] = form.get(ad)!;
  }
  for (const ad of coklu) sonuc[ad] = form.getAll(ad);
  return sonuc;
}

/**
 * Beklenmeyen hatayı günlüğe yazar. Yalnızca eylem adı ve hata kodu; kişisel veri
 * yazılmaz. Hesap askıdaysa nedeni, veritabanındaki hız sınırı aşıldıysa ne kadar
 * bekleneceği kullanıcıya söylenir.
 */
export function hatayiYaz(eylem: string, hata: unknown): Sonuc<never> {
  const { code, status, name } = (hata ?? {}) as { code?: string; status?: number; name?: string };
  if (code === ASKIDA_KODU) return { tamam: false, hata: ASKIDA };
  const bekle = yazmaSiniri((hata ?? {}) as { code?: string; details?: string });
  if (bekle) return bekle;
  console.error(`[${eylem}] işlem başarısız`, { code, status, name });
  return { tamam: false, hata: GENEL_HATA };
}
