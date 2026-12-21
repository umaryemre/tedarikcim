import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { yonetimIstemcisi } from "@/lib/supabase/yonetim";

type Sinir = { sinir: number; saniye: number };

const DAKIKA = 60;

/** Eylem başına sınırlar. `kisi` e-posta ya da kullanıcı, `ip` bağlantı adresi içindir. */
const SINIRLAR = {
  giris: { kisi: { sinir: 10, saniye: 15 * DAKIKA }, ip: { sinir: 50, saniye: 15 * DAKIKA } },
  kayit: { kisi: { sinir: 5, saniye: 60 * DAKIKA }, ip: { sinir: 20, saniye: 60 * DAKIKA } },
  parola: { kisi: { sinir: 5, saniye: 60 * DAKIKA }, ip: { sinir: 20, saniye: 60 * DAKIKA } },
  onay: { kisi: { sinir: 10, saniye: 15 * DAKIKA }, ip: { sinir: 50, saniye: 15 * DAKIKA } },
  basvuru: { kisi: { sinir: 10, saniye: 60 * DAKIKA }, ip: { sinir: 50, saniye: 60 * DAKIKA } },
  // Veritabanı da saatte 20 ilanla sınırlar; burası başarısız denemeyi de sayar.
  ilan: { kisi: { sinir: 20, saniye: 60 * DAKIKA }, ip: { sinir: 100, saniye: 60 * DAKIKA } },
  ilan_duzenle: { kisi: { sinir: 60, saniye: 60 * DAKIKA }, ip: { sinir: 300, saniye: 60 * DAKIKA } },
  urun: { kisi: { sinir: 120, saniye: 60 * DAKIKA }, ip: { sinir: 600, saniye: 60 * DAKIKA } },
  teklif: { kisi: { sinir: 60, saniye: 60 * DAKIKA }, ip: { sinir: 300, saniye: 60 * DAKIKA } },
  anlasma: { kisi: { sinir: 60, saniye: 60 * DAKIKA }, ip: { sinir: 300, saniye: 60 * DAKIKA } },
  // Veritabanı da dakikada 30 mesajla sınırlar.
  mesaj: { kisi: { sinir: 30, saniye: DAKIKA }, ip: { sinir: 150, saniye: DAKIKA } },
  sohbet: { kisi: { sinir: 60, saniye: 60 * DAKIKA }, ip: { sinir: 300, saniye: 60 * DAKIKA } },
  // Veritabanı da saatte 10 şikâyetle sınırlar.
  sikayet: { kisi: { sinir: 10, saniye: 60 * DAKIKA }, ip: { sinir: 50, saniye: 60 * DAKIKA } },
  // Ayrıca kullanıcı başına günlük kota vardır (src/lib/ai/kullanim.ts).
  ai: { kisi: { sinir: 10, saniye: 10 * DAKIKA }, ip: { sinir: 60, saniye: 10 * DAKIKA } },
  // Aşılınca arama durmaz, vektörsüz sürer (src/lib/ai/eslestirme.ts).
  firma_ara: { kisi: { sinir: 60, saniye: 10 * DAKIKA }, ip: { sinir: 300, saniye: 10 * DAKIKA } },
} satisfies Record<string, { kisi: Sinir; ip: Sinir }>;

export const HIZ_SINIRI_ILETISI = "Çok fazla deneme yapıldı. Biraz bekleyip yeniden deneyin.";

function anahtar(eylem: string, tur: string, deger: string): string {
  return `${eylem}:${tur}:${createHash("sha256").update(deger).digest("hex")}`;
}

/**
 * Denemeyi sayar, sınır aşılmadıysa true döner. Sayaç okunamazsa hata
 * fırlatır: sınır denetlenemiyorken istek geçirilmez.
 */
export async function hizSiniriIcinde(
  eylem: keyof typeof SINIRLAR,
  kisi: string,
): Promise<boolean> {
  const basliklar = await headers();
  // Yayında bu başlığı barındırma hizmeti yazar; istemcinin gönderdiği değer ezilir.
  const ip = basliklar.get("x-forwarded-for")?.split(",")[0]?.trim() || "bilinmiyor";
  const sinirlar = SINIRLAR[eylem];
  const istemci = yonetimIstemcisi();

  const sonuclar = await Promise.all(
    ([["kisi", kisi, sinirlar.kisi], ["ip", ip, sinirlar.ip]] as const).map(
      ([tur, deger, { sinir, saniye }]) =>
        istemci.rpc("hiz_siniri_dene", {
          p_anahtar: anahtar(eylem, tur, deger),
          p_sinir: sinir,
          p_saniye: saniye,
        }),
    ),
  );
  for (const { error } of sonuclar) {
    if (error) throw new Error("Hız sınırı denetlenemedi.", { cause: error });
  }
  return sonuclar.every(({ data }) => data === true);
}
