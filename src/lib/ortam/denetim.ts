import { z } from "zod";

/**
 * Ortam değişkenlerinin tek listesi ve denetimi. Saf işlevdir: değerleri parametre olarak
 * alır, kimseye bağlanmaz. Uygulama açılırken `src/instrumentation.ts` çağırır.
 *
 * "hata": uygulamanın temel işi çalışmaz (ör. Supabase adresi yok).
 * "uyari": uygulama çalışır ama yayında eksik ya da yanlış bir şey var.
 */
export type Onem = "hata" | "uyari";
export type OrtamSorunu = { ad: string; onem: Onem; ileti: string };
type Ortam = Record<string, string | undefined>;

export type OrtamDegiskeni = {
  ad: string;
  /** Tarayıcıya açık mı (`NEXT_PUBLIC_`)? */
  acik: boolean;
  zorunlu: boolean;
  aciklama: string;
};

/** Belgede (`.env.example`, `docs/YAYIN.md`) anlatılan bütün değişkenler. */
export const ORTAM_DEGISKENLERI: readonly OrtamDegiskeni[] = [
  { ad: "NEXT_PUBLIC_SUPABASE_URL", acik: true, zorunlu: true, aciklama: "Supabase proje adresi" },
  { ad: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", acik: true, zorunlu: true, aciklama: "Supabase açık anahtarı (sb_publishable_…)" },
  { ad: "SUPABASE_SECRET_KEY", acik: false, zorunlu: true, aciklama: "Supabase gizli anahtarı (sb_secret_…); RLS'yi aşar" },
  { ad: "NEXT_PUBLIC_SITE_URL", acik: true, zorunlu: false, aciklama: "Sitenin herkese açık adresi; paylaşım görseli ve site haritası" },
  { ad: "NEXT_PUBLIC_ILETISIM_EPOSTA", acik: true, zorunlu: false, aciklama: "Yasal metinlerdeki başvuru adresi" },
  { ad: "NEXT_PUBLIC_ORNEK_VERI", acik: true, zorunlu: false, aciklama: "\"1\": her sayfada verinin örnek olduğunu söyleyen şerit" },
  { ad: "ANTHROPIC_API_KEY", acik: false, zorunlu: false, aciklama: "Claude API anahtarı; boşsa öneriler kapalıdır" },
  { ad: "AI_TALEP_MODELI", acik: false, zorunlu: false, aciklama: "Talep düzenleme modeli; boşsa claude-haiku-5-5" },
  { ad: "AI_PARCA_MODELI", acik: false, zorunlu: false, aciklama: "Parça ayırma modeli; boşsa claude-sonnet-5-5" },
  { ad: "AI_GUNLUK_KOTA", acik: false, zorunlu: false, aciklama: "Kullanıcı başına günlük öneri hakkı; boşsa 20" },
  { ad: "AI_SAGLAYICI", acik: false, zorunlu: false, aciklama: "\"sahte\": internete çıkmayan deneme sağlayıcısı (yayında yok sayılır)" },
  { ad: "AI_VEKTOR", acik: false, zorunlu: false, aciklama: "\"kapali\": benzerlik araması yalnızca sözcüklerle çalışır" },
  { ad: "AI_MODEL_KLASORU", acik: false, zorunlu: false, aciklama: "Yerel vektör modelinin klasörü; boşsa .modeller" },
];

const YEREL_SUNUCULAR = new Set(["localhost", "127.0.0.1", "[::1]"]);

const adres = z.url({ protocol: /^https?$/ });
const model = z.string().regex(/^claude-[a-z0-9.-]+$/);
const kota = z.coerce.number().int().min(0).max(1000);

function yerelMi(deger: string): boolean {
  try {
    return YEREL_SUNUCULAR.has(new URL(deger).hostname);
  } catch {
    return false;
  }
}

/**
 * Değişkenleri denetler. `uretim` true ise yayına özgü kurallar da uygulanır
 * (https, sahte sağlayıcı, site adresi, iletişim adresi).
 */
export function ortamiDenetle(ortam: Ortam, uretim: boolean): OrtamSorunu[] {
  const sorunlar: OrtamSorunu[] = [];
  const ekle = (ad: string, onem: Onem, ileti: string) => sorunlar.push({ ad, onem, ileti });
  const deger = (ad: string) => ortam[ad]?.trim() || undefined;

  for (const { ad, zorunlu, aciklama } of ORTAM_DEGISKENLERI) {
    if (zorunlu && !deger(ad)) ekle(ad, "hata", `tanımlı değil (${aciklama}).`);
  }

  const supabase = deger("NEXT_PUBLIC_SUPABASE_URL");
  if (supabase) {
    if (!adres.safeParse(supabase).success) {
      ekle("NEXT_PUBLIC_SUPABASE_URL", "hata", "geçerli bir http(s) adresi değil.");
    } else if (uretim && supabase.startsWith("http:") && !yerelMi(supabase)) {
      ekle("NEXT_PUBLIC_SUPABASE_URL", "hata", "yayında https ile başlamalı; oturum çerezi güvenli gönderilemez.");
    }
  }

  // Gizli anahtarın tarayıcıya açık değişkene yazılması en tehlikeli karışıklıktır.
  if (deger("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY")?.startsWith("sb_secret_")) {
    ekle(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "hata",
      "gizli anahtar (sb_secret_…) yazılmış; tarayıcıya açık değişkene yalnızca açık anahtar girer.",
    );
  }
  if (deger("SUPABASE_SECRET_KEY")?.startsWith("sb_publishable_")) {
    ekle("SUPABASE_SECRET_KEY", "hata", "açık anahtar (sb_publishable_…) yazılmış; gizli anahtar gerekir.");
  }

  const site = deger("NEXT_PUBLIC_SITE_URL");
  if (site && !adres.safeParse(site).success) {
    ekle("NEXT_PUBLIC_SITE_URL", "uyari", "geçerli bir http(s) adresi değil; paylaşım görseli ve site haritası yanlış adres gösterir.");
  } else if (uretim && !site && !deger("VERCEL_PROJECT_PRODUCTION_URL")) {
    ekle("NEXT_PUBLIC_SITE_URL", "uyari", "tanımlı değil; paylaşım görseli ve site haritası http://localhost:3000 adresini gösterir.");
  }

  const eposta = deger("NEXT_PUBLIC_ILETISIM_EPOSTA");
  if (eposta && !z.email().safeParse(eposta).success) {
    ekle("NEXT_PUBLIC_ILETISIM_EPOSTA", "uyari", "geçerli bir e-posta adresi değil.");
  } else if (uretim && !eposta) {
    ekle("NEXT_PUBLIC_ILETISIM_EPOSTA", "uyari", "tanımlı değil; KVKK başvuru adresi yasal metinlerde görünmez.");
  }

  for (const ad of ["AI_TALEP_MODELI", "AI_PARCA_MODELI"]) {
    const secilen = deger(ad);
    if (secilen && !model.safeParse(secilen).success) {
      ekle(ad, "uyari", "bir Claude model kimliğine benzemiyor (ör. claude-sonnet-5-5).");
    }
  }
  const gunluk = deger("AI_GUNLUK_KOTA");
  if (gunluk && !kota.safeParse(gunluk).success) {
    ekle("AI_GUNLUK_KOTA", "uyari", "0 ile 1000 arasında tam sayı olmalı; varsayılan 20 kullanılır.");
  }
  const saglayici = deger("AI_SAGLAYICI");
  if (saglayici && saglayici !== "sahte") {
    ekle("AI_SAGLAYICI", "uyari", `yalnızca "sahte" ya da boş olabilir.`);
  } else if (saglayici === "sahte" && uretim) {
    ekle("AI_SAGLAYICI", "uyari", `"sahte" yayında yok sayılır; öneriler için ANTHROPIC_API_KEY gerekir.`);
  }
  const ornek = deger("NEXT_PUBLIC_ORNEK_VERI");
  if (ornek && ornek !== "1") ekle("NEXT_PUBLIC_ORNEK_VERI", "uyari", `yalnızca "1" ya da boş olabilir; örnek veri şeridi görünmez.`);
  const vektor = deger("AI_VEKTOR");
  if (vektor && vektor !== "kapali") ekle("AI_VEKTOR", "uyari", `yalnızca "kapali" ya da boş olabilir.`);

  return sorunlar;
}

/** Günlüğe yazılacak çok satırlı ileti. Değer yazılmaz, yalnızca ad ve sorun. */
export function ortamRaporu(sorunlar: readonly OrtamSorunu[]): string {
  const hataSayisi = sorunlar.filter(({ onem }) => onem === "hata").length;
  const baslik =
    hataSayisi > 0
      ? `Ortam değişkenlerinde ${hataSayisi} eksik ya da yanlış değer var; uygulama veritabanına bağlanamaz.`
      : "Ortam değişkenlerinde uyarı var; uygulama çalışır.";
  const satirlar = sorunlar.map(({ ad, onem, ileti }) => `  ${onem === "hata" ? "✗" : "!"} ${ad} ${ileti}`);
  return [baslik, ...satirlar, "  Değişkenlerin listesi: .env.example ve docs/YAYIN.md"].join("\n");
}
