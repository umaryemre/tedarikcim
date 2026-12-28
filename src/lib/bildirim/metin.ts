import { ANLASMA_DURUMU_ETIKETI } from "@/lib/etiketler";

/** Türler ve ne zaman yazıldıkları: supabase/migrations/…_mesaj_bildirim.sql, …_puan_itiraz.sql, …_yonetici.sql, …_denetim.sql ve …_firmaya_ulasma.sql. */
const METINLER: Record<string, string> = {
  yeni_teklif: "Yeni teklif geldi",
  teklif_istegi: "Sizden teklif isteniyor",
  teklif_kabul: "Teklifiniz kabul edildi",
  teklif_ret: "Teklifiniz reddedildi",
  yeni_mesaj: "Yeni mesaj",
  kapora_ulasmadi: "Kaporanın ulaşmadığı bildirildi",
  numune_duzeltme: "Numunede düzeltme istendi",
  itirazda: "Siparişe itiraz açıldı",
  itiraz_yaniti: "İtirazınıza yanıt geldi",
  itiraz_surdur: "İtiraz karara bağlandı: sipariş sürüyor",
  itiraz_iptal: "İtiraz karara bağlandı: anlaşma iptal edildi",
  itiraz_tamamlandi: "İtiraz karara bağlandı: sipariş tamamlandı sayıldı",
  tamamlandi: "Sipariş tamamlandı",
  iptal: "Anlaşma iptal edildi",
  basvuru_onaylandi: "Doğrulama başvurunuz onaylandı",
  basvuru_reddedildi: "Doğrulama başvurunuz reddedildi",
  ilan_kaldirildi: "İlanınız yönetici tarafından yayından kaldırıldı",
  urun_kaldirildi: "Ürününüz yönetici tarafından katalogdan kaldırıldı",
  sikayet_hakli: "Şikâyet ettiğiniz ilan yayından kaldırıldı",
  sikayet_yersiz: "Şikâyetiniz incelendi, yersiz bulundu",
  hesap_askida: "Hesabınız askıya alındı",
  hesap_acildi: "Hesabınız yeniden açıldı",
};

/** Olayın adı. Diğer anlaşma adımları durumun kendi etiketiyle yazılır. */
export function bildirimMetni(tur: string): string {
  if (Object.hasOwn(METINLER, tur)) return METINLER[tur];
  if (Object.hasOwn(ANLASMA_DURUMU_ETIKETI, tur)) {
    return `Sipariş: ${ANLASMA_DURUMU_ETIKETI[tur as keyof typeof ANLASMA_DURUMU_ETIKETI]}`;
  }
  return "Bildirim";
}

const YONETICI_KARARLARI = ["basvuru_reddedildi", "ilan_kaldirildi", "urun_kaldirildi", "sikayet_yersiz", "hesap_askida", "hesap_acildi"];

/** Ayrıntı satırının başındaki sözcük; mesajda ve teklifte kimden geldiği yazılır. */
export function bildirimAyrintisi(tur: string, govde: string | null): string | null {
  if (!govde) return null;
  if (tur === "yeni_mesaj" || tur === "yeni_teklif") return `Gönderen: ${govde}`;
  if (tur === "teklif_istegi") return `İsteyen: ${govde}`;
  if (tur === "teklif_ret") return `Ret nedeni: ${govde}`;
  if (tur === "itiraz_yaniti") return `Yanıt: ${govde}`;
  if (YONETICI_KARARLARI.includes(tur)) return `Gerekçe: ${govde}`;
  if (tur.startsWith("itiraz_")) return `Karar gerekçesi: ${govde}`;
  return `Açıklama: ${govde}`;
}

/** Zilin yanındaki sayı; üç basamağa taşmaz. */
export function sayacYaz(sayi: number): string {
  return sayi > 99 ? "99+" : String(sayi);
}
