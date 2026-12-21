import { ANLASMA_DURUMU_ETIKETI } from "@/lib/etiketler";

/** Türler ve ne zaman yazıldıkları: supabase/migrations/…_mesaj_bildirim.sql. */
const METINLER: Record<string, string> = {
  yeni_teklif: "Yeni teklif geldi",
  teklif_kabul: "Teklifiniz kabul edildi",
  teklif_ret: "Teklifiniz reddedildi",
  yeni_mesaj: "Yeni mesaj",
  kapora_ulasmadi: "Kaporanın ulaşmadığı bildirildi",
  numune_duzeltme: "Numunede düzeltme istendi",
  itirazda: "Siparişe itiraz açıldı",
  tamamlandi: "Sipariş tamamlandı",
  iptal: "Anlaşma iptal edildi",
};

/** Olayın adı. Diğer anlaşma adımları durumun kendi etiketiyle yazılır. */
export function bildirimMetni(tur: string): string {
  if (Object.hasOwn(METINLER, tur)) return METINLER[tur];
  if (Object.hasOwn(ANLASMA_DURUMU_ETIKETI, tur)) {
    return `Sipariş: ${ANLASMA_DURUMU_ETIKETI[tur as keyof typeof ANLASMA_DURUMU_ETIKETI]}`;
  }
  return "Bildirim";
}

/** Ayrıntı satırının başındaki sözcük; mesajda ve teklifte kimden geldiği yazılır. */
export function bildirimAyrintisi(tur: string, govde: string | null): string | null {
  if (!govde) return null;
  if (tur === "yeni_mesaj" || tur === "yeni_teklif") return `Gönderen: ${govde}`;
  if (tur === "teklif_ret") return `Ret nedeni: ${govde}`;
  return `Açıklama: ${govde}`;
}

/** Zilin yanındaki sayı; üç basamağa taşmaz. */
export function sayacYaz(sayi: number): string {
  return sayi > 99 ? "99+" : String(sayi);
}
