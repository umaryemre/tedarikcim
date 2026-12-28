import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { cokDeneme } from "./bekleme";
import type { Sonuc } from "@/lib/form/sonuc";
import { yonetimIstemcisi } from "@/lib/supabase/yonetim";

type Sinir = { sinir: number; saniye: number };

const DAKIKA = 60;

/** Eylem başına sınırlar. `kisi` e-posta ya da kullanıcı, `ip` bağlantı adresi içindir. */
const SINIRLAR = {
  // Kişi anahtarı e-posta ve IP'dir: e-postayı bilen biri sahibinin girişini kilitleyemez.
  giris: { kisi: { sinir: 10, saniye: 15 * DAKIKA }, ip: { sinir: 50, saniye: 15 * DAKIKA } },
  // Aynı e-postaya farklı adreslerden parola denemesi.
  giris_eposta: { kisi: { sinir: 100, saniye: 60 * DAKIKA }, ip: { sinir: 200, saniye: 60 * DAKIKA } },
  kayit: { kisi: { sinir: 5, saniye: 60 * DAKIKA }, ip: { sinir: 20, saniye: 60 * DAKIKA } },
  parola: { kisi: { sinir: 5, saniye: 60 * DAKIKA }, ip: { sinir: 20, saniye: 60 * DAKIKA } },
  onay: { kisi: { sinir: 10, saniye: 15 * DAKIKA }, ip: { sinir: 50, saniye: 15 * DAKIKA } },
  basvuru: { kisi: { sinir: 10, saniye: 60 * DAKIKA }, ip: { sinir: 50, saniye: 60 * DAKIKA } },
  profil: { kisi: { sinir: 60, saniye: 60 * DAKIKA }, ip: { sinir: 300, saniye: 60 * DAKIKA } },
  // Veritabanı da saatte 20 ilanla sınırlar; burası başarısız denemeyi de sayar.
  ilan: { kisi: { sinir: 20, saniye: 60 * DAKIKA }, ip: { sinir: 100, saniye: 60 * DAKIKA } },
  ilan_duzenle: { kisi: { sinir: 60, saniye: 60 * DAKIKA }, ip: { sinir: 300, saniye: 60 * DAKIKA } },
  urun: { kisi: { sinir: 120, saniye: 60 * DAKIKA }, ip: { sinir: 600, saniye: 60 * DAKIKA } },
  teklif: { kisi: { sinir: 60, saniye: 60 * DAKIKA }, ip: { sinir: 300, saniye: 60 * DAKIKA } },
  anlasma: { kisi: { sinir: 60, saniye: 60 * DAKIKA }, ip: { sinir: 300, saniye: 60 * DAKIKA } },
  // Veritabanı da dakikada 30 mesajla sınırlar.
  mesaj: { kisi: { sinir: 30, saniye: DAKIKA }, ip: { sinir: 150, saniye: DAKIKA } },
  sohbet: { kisi: { sinir: 60, saniye: 60 * DAKIKA }, ip: { sinir: 300, saniye: 60 * DAKIKA } },
  // Veritabanı da günde 30 istekle sınırlar.
  teklif_iste: { kisi: { sinir: 30, saniye: 60 * DAKIKA }, ip: { sinir: 150, saniye: 60 * DAKIKA } },
  // Veritabanı da saatte 10 şikâyetle sınırlar.
  sikayet: { kisi: { sinir: 10, saniye: 60 * DAKIKA }, ip: { sinir: 50, saniye: 60 * DAKIKA } },
  // Ayrıca kullanıcı başına günlük kota vardır (src/lib/ai/kullanim.ts).
  ai: { kisi: { sinir: 10, saniye: 10 * DAKIKA }, ip: { sinir: 60, saniye: 10 * DAKIKA } },
  // Aşılınca arama durmaz, vektörsüz sürer (src/lib/ai/eslestirme.ts).
  firma_ara: { kisi: { sinir: 60, saniye: 10 * DAKIKA }, ip: { sinir: 300, saniye: 10 * DAKIKA } },
} satisfies Record<string, { kisi: Sinir; ip: Sinir }>;

function anahtar(eylem: string, tur: string, deger: string): string {
  return `${eylem}:${tur}:${createHash("sha256").update(deger).digest("hex")}`;
}

/**
 * Bağlantının geldiği adres. Barındırma hizmeti (Vercel) `x-real-ip` başlığını kendisi
 * yazar, istemcinin gönderdiğini ezer. Uygulama doğrudan açılırsa başlığa güvenilmez:
 * her istekte başka adres yazan istemci IP sınırını aşardı.
 */
export async function baglantiAdresi(): Promise<string> {
  return (process.env.VERCEL && (await headers()).get("x-real-ip")?.trim()) || "bilinmiyor";
}

/**
 * Denemeyi sayar. Sınır aşılmadıysa null, aşıldıysa ne kadar bekleneceğini söyleyen
 * sonuç döner. Sayaç okunamazsa hata fırlatır: sınır denetlenemiyorken istek geçirilmez.
 */
export async function hizSiniri(
  eylem: keyof typeof SINIRLAR,
  kisi: string,
): Promise<(Sonuc<never> & { tamam: false }) | null> {
  const ip = await baglantiAdresi();
  const sinirlar = SINIRLAR[eylem];
  const istemci = yonetimIstemcisi();
  const sayaclar: [string, string, Sinir][] = [["kisi", kisi, sinirlar.kisi]];
  // Adres bilinmiyorsa IP sınırı herkesi birlikte kilitlerdi; yalnızca kişi sayılır.
  if (ip !== "bilinmiyor") sayaclar.push(["ip", ip, sinirlar.ip]);

  const sonuclar = await Promise.all(
    sayaclar.map(([tur, deger, { sinir, saniye }]) =>
      istemci.rpc("hiz_siniri_bekle", {
        p_anahtar: anahtar(eylem, tur, deger),
        p_sinir: sinir,
        p_saniye: saniye,
      }),
    ),
  );
  let bekle = 0;
  for (const { data, error } of sonuclar) {
    if (error) throw new Error("Hız sınırı denetlenemedi.", { cause: error });
    bekle = Math.max(bekle, data);
  }
  return bekle > 0 ? cokDeneme(bekle) : null;
}
