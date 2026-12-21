import type { GonderiDurumu, GonderiTuru } from "@/lib/gonderi/kurallar";
import type { Database } from "@/lib/supabase/veritabani";

type Turler = Database["public"]["Enums"];
export type TeklifDurumu = Turler["teklif_durumu"];

// Sınırlar veritabanındaki `teklifler_sinirlar` kısıtıyla aynıdır.
export const EN_COK_SURE = 730;
/** 10.000.000,00 ₺ */
export const EN_YUKSEK_EK_UCRET = 1_000_000_000;
export const EN_UZUN_GECERLILIK = 180;
export const VARSAYILAN_GECERLILIK = 14;
export const EN_COK_NOT = 2000;
export const EN_COK_RET_NEDENI = 500;

/** "2026-12-14" gününe gün ekler. */
export function gunEkle(gun: string, sayi: number): string {
  const tarih = new Date(`${gun}T00:00:00Z`);
  tarih.setUTCDate(tarih.getUTCDate() + sayi);
  return tarih.toISOString().slice(0, 10);
}

export type Maliyet = {
  birim_fiyat_kurus: number;
  /** Boş değer "belirtilmedi" demektir ve toplama sıfır olarak girer. */
  kalip_maliyeti_kurus: number | null;
  numune_ucreti_kurus: number | null;
};

/** İstenen adette toplam maliyet (kuruş): birim fiyat × adet + kalıp + numune. */
export function toplamMaliyet(teklif: Maliyet, adet: number): number {
  return (
    teklif.birim_fiyat_kurus * adet +
    (teklif.kalip_maliyeti_kurus ?? 0) +
    (teklif.numune_ucreti_kurus ?? 0)
  );
}

/** Toplama girmeyen, firmanın belirtmediği tutarlar. */
export function eksikTutarlar(teklif: Maliyet & { numune: boolean }): string[] {
  return [
    ...(teklif.kalip_maliyeti_kurus === null ? ["kalıp maliyeti"] : []),
    ...(teklif.numune && teklif.numune_ucreti_kurus === null ? ["numune ücreti"] : []),
  ];
}

/** Süresi geçen bekleyen teklif veritabanında güncellenmez; durumu tarihinden okunur. */
export function gecerliDurum(
  { durum, gecerlilik_tarihi }: { durum: TeklifDurumu; gecerlilik_tarihi: string },
  bugun: string,
): TeklifDurumu {
  return durum === "beklemede" && gecerlilik_tarihi < bugun ? "suresi_doldu" : durum;
}

// ---------------------------------------------------------------------------
// Teklif verme yetkisi
// ---------------------------------------------------------------------------

const TEKLIF_VEREN: Partial<Record<GonderiTuru, Turler["rol"]>> = {
  uretim_talebi: "uretici",
  toptan_alim: "toptanci",
};

export type TeklifEngeli = "oturum" | "kendi_ilani" | "teklif_alinmaz" | "kapali" | "rol";

/**
 * Kullanıcının ilana teklif vermesini engelleyen neden; engel yoksa null. Aynı
 * kuralı veritabanı da uygular.
 */
export function teklifEngeli(
  gonderi: { sahip_id: string; tur: GonderiTuru; durum: GonderiDurumu },
  oturum: { kullaniciId: string; roller: readonly Turler["rol"][] } | null,
): TeklifEngeli | null {
  const rol = TEKLIF_VEREN[gonderi.tur];
  if (!rol) return "teklif_alinmaz";
  if (gonderi.durum !== "yayinda") return "kapali";
  if (!oturum) return "oturum";
  if (oturum.kullaniciId === gonderi.sahip_id) return "kendi_ilani";
  return oturum.roller.includes(rol) ? null : "rol";
}

/** Talep, teklif alabilen iki türden biri mi? */
export function teklifAlirMi(tur: GonderiTuru): boolean {
  return TEKLIF_VEREN[tur] !== undefined;
}

/**
 * Kapsamda (parça kimliği; tamamı için null) yeni anlaşma yapılabilir mi?
 * Tamamı için yapılan anlaşma her parçayı, bir parçanın anlaşması "tamamı"
 * kapsamını kapatır.
 */
export function kapsamAcik(anlasilan: readonly (string | null)[], parcaId: string | null): boolean {
  if (parcaId === null) return anlasilan.length === 0;
  return !anlasilan.includes(null) && !anlasilan.includes(parcaId);
}

/** Talebin tamamı ya da bütün parçaları için anlaşma yapıldı mı? İlan yeniden açılamaz. */
export function anlasmaTamam(
  anlasilan: readonly (string | null)[],
  parcalar: readonly { id: string }[],
): boolean {
  return (
    anlasilan.includes(null) ||
    (parcalar.length > 0 && parcalar.every(({ id }) => anlasilan.includes(id)))
  );
}

export type KabulEngeli = "karar_verilmis" | "suresi_doldu" | "kapsam_kapali";

/** Teklifin kabul edilmesini engelleyen neden; engel yoksa null. */
export function kabulEngeli(
  teklif: { durum: TeklifDurumu; gecerlilik_tarihi: string; parca_id: string | null },
  anlasilan: readonly (string | null)[],
  bugun: string,
): KabulEngeli | null {
  const durum = gecerliDurum(teklif, bugun);
  if (durum === "suresi_doldu") return "suresi_doldu";
  if (durum !== "beklemede") return "karar_verilmis";
  return kapsamAcik(anlasilan, teklif.parca_id) ? null : "kapsam_kapali";
}

/** Kabul edilirse kendiliğinden kapanacak bekleyen teklifler. */
export function kapanacaklar<T extends { id: string; durum: TeklifDurumu; parca_id: string | null }>(
  teklifler: readonly T[],
  secilen: T,
): T[] {
  return teklifler.filter(
    ({ id, durum, parca_id }) =>
      id !== secilen.id &&
      durum === "beklemede" &&
      (secilen.parca_id === null || parca_id === secilen.parca_id),
  );
}

// ---------------------------------------------------------------------------
// Karşılaştırma
// ---------------------------------------------------------------------------

export const SIRALAMALAR = ["toplam", "sure", "fiyat"] as const;
export type Siralama = (typeof SIRALAMALAR)[number];

export function siralamaOku(deger: unknown): Siralama {
  return SIRALAMALAR.find((siralama) => siralama === deger) ?? "toplam";
}

type SiralanacakTeklif = Maliyet & {
  sure_gun: number;
  durum: TeklifDurumu;
  gecerlilik_tarihi: string;
  olusturulma: string;
};

const DURUM_SIRASI: Record<TeklifDurumu, number> = {
  kabul: 0,
  beklemede: 1,
  suresi_doldu: 2,
  ret: 3,
  geri_cekildi: 4,
};

/** Kabul edilen ve bekleyen teklifler üstte; içlerinde seçilen ölçüte göre küçükten büyüğe. */
export function teklifleriSirala<T extends SiralanacakTeklif>(
  teklifler: readonly T[],
  adet: number,
  siralama: Siralama,
  bugun: string,
): T[] {
  const olcut = (teklif: T) =>
    siralama === "sure"
      ? teklif.sure_gun
      : siralama === "fiyat"
        ? teklif.birim_fiyat_kurus
        : toplamMaliyet(teklif, adet);
  const durumSirasi = (teklif: T) => DURUM_SIRASI[gecerliDurum(teklif, bugun)];
  return teklifler.toSorted(
    (a, b) =>
      durumSirasi(a) - durumSirasi(b) ||
      olcut(a) - olcut(b) ||
      toplamMaliyet(a, adet) - toplamMaliyet(b, adet) ||
      a.olusturulma.localeCompare(b.olusturulma),
  );
}

export type Kapsam = { parcaId: string | null; ad: string; adet: number };

export const TAMAMI = "Talebin tamamı";

/** Talebin teklif verilebilecek kapsamları: önce tamamı, sonra parçalar sırasıyla. */
export function kapsamlar(gonderi: {
  adet: number;
  parcalar: readonly { id: string; ad: string; adet: number }[];
}): Kapsam[] {
  return [
    { parcaId: null, ad: TAMAMI, adet: gonderi.adet },
    ...gonderi.parcalar.map(({ id, ad, adet }) => ({ parcaId: id, ad, adet })),
  ];
}
