import type { Rol } from "./oturum";

/** Oturum isteyen adreslerin ön ekleri. */
export const KORUNAN_YOLLAR = ["/profil", "/dogrulama", "/gonderi/yeni", "/stok/yeni", "/tekliflerim", "/anlasmalar", "/mesajlar", "/bildirimler", "/uretici-bul", "/yonetim"];

/** Oturumu açık kullanıcının göremeyeceği adresler. */
export const OTURUMSUZ_YOLLAR = ["/giris", "/kayit"];

/** Yalnızca site içi yolu kabul eder; dış adrese yönlendirmeyi engeller. */
export function guvenliYol(yol: unknown, varsayilan: string): string {
  if (typeof yol !== "string" || !yol.startsWith("/") || yol.length > 500) return varsayilan;
  try {
    const taban = "http://site.invalid";
    const adres = new URL(yol, taban);
    if (adres.origin !== taban || adres.pathname.startsWith("//")) return varsayilan;
    return adres.pathname + adres.search;
  } catch {
    return varsayilan;
  }
}

/** Girişten sonra açılacak sayfa. */
export function baslangicYolu(roller: readonly Rol[]): string {
  return roller.includes("yonetici") ? "/yonetim" : "/akis";
}

export type MenuOgesi = { ad: string; yol: string };

/** Yönetim bölümünün kendi menüsü; üst menüde tek bağlantı vardır. */
export const YONETIM_MENUSU: readonly MenuOgesi[] = [
  { ad: "Özet", yol: "/yonetim" },
  { ad: "Başvurular", yol: "/yonetim/dogrulamalar" },
  { ad: "İtirazlar", yol: "/yonetim/itirazlar" },
  { ad: "Şikâyetler", yol: "/yonetim/ilanlar" },
  { ad: "Kullanıcılar", yol: "/yonetim/kullanicilar" },
  { ad: "İşlem kaydı", yol: "/yonetim/islem-kaydi" },
];

/** Role göre menü. Yalnızca var olan sayfalar yazılır; yeni sayfa fazında eklenir. */
export function menuOgeleri(roller: readonly Rol[]): MenuOgesi[] {
  const ogeler: MenuOgesi[] = [
    { ad: "Akış", yol: "/akis" },
    { ad: "Stok", yol: "/stok" },
    { ad: "Üretici bul", yol: "/uretici-bul" },
  ];
  const teklifVerir = roller.includes("uretici") || roller.includes("toptanci");
  if (teklifVerir) ogeler.push({ ad: "Tekliflerim", yol: "/tekliflerim" });
  if (teklifVerir || roller.includes("alici")) {
    ogeler.push({ ad: "Anlaşmalarım", yol: "/anlasmalar" }, { ad: "Mesajlar", yol: "/mesajlar" });
  }
  if (roller.includes("yonetici")) {
    ogeler.push({ ad: "Yönetim", yol: "/yonetim" });
  }
  if (teklifVerir) ogeler.push({ ad: "Doğrulama", yol: "/dogrulama" });
  ogeler.push({ ad: "Profil", yol: "/profil" });
  return ogeler;
}
