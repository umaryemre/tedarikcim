import { z } from "zod";
import { ITIRAZ_SONUCU_ETIKETI, ROL_ETIKETI } from "@/lib/etiketler";

/** `islem_kaydi.eylem` değerleri ve ekrandaki adları. Yeni eylem yazan geçiş buraya da ekler. */
export const EYLEM_ETIKETI = {
  basvuru_onaylandi: "Başvuru onaylandı",
  basvuru_reddedildi: "Başvuru reddedildi",
  ilan_kaldirildi: "İlan yayından kaldırıldı",
  urun_kaldirildi: "Ürün katalogdan kaldırıldı",
  sikayet_yersiz: "Şikâyet yersiz bulundu",
  itiraz_karari: "İtiraz karara bağlandı",
  yazisma_okundu: "Yazışma okundu",
  hesap_askiya_alindi: "Hesap askıya alındı",
  hesap_acildi: "Hesap yeniden açıldı",
  rol_eklendi: "Rol eklendi",
  rol_kaldirildi: "Rol kaldırıldı",
  teklif_kabul: "Teklif kabul edildi",
  teklif_ret: "Teklif reddedildi",
} as const;

export type Eylem = keyof typeof EYLEM_ETIKETI;
export const EYLEMLER = Object.keys(EYLEM_ETIKETI) as [Eylem, ...Eylem[]];

export function eylemMetni(eylem: string): string {
  return Object.hasOwn(EYLEM_ETIKETI, eylem) ? EYLEM_ETIKETI[eylem as Eylem] : eylem;
}

const ayrintiSemasi = z.object({
  baslik: z.string().optional().catch(undefined),
  gonderi_id: z.uuid().optional().catch(undefined),
  rol: z.enum(["alici", "uretici", "toptanci", "yonetici"]).optional().catch(undefined),
  sonuc: z.enum(["surdur", "iptal", "tamamlandi"]).optional().catch(undefined),
});

type Kayit = { hedef_tablo: string | null; hedef_id: string | null; ayrinti: unknown };

/** İşlemin ilgili olduğu kayıt: ekrandaki adı ve yönetim sayfası. */
export function kayitHedefi({ hedef_tablo, hedef_id, ayrinti }: Kayit): { ad: string; yol: string } | null {
  if (!hedef_id) return null;
  const { baslik, gonderi_id } = ayrintiSemasi.catch({}).parse(ayrinti);
  switch (hedef_tablo) {
    case "gonderiler":
      return { ad: baslik ?? "İlan", yol: `/yonetim/ilanlar/${hedef_id}` };
    case "stok_urunleri":
      return { ad: baslik ?? "Ürün", yol: `/stok/${hedef_id}` };
    case "teklifler":
      return gonderi_id ? { ad: "Teklifin ilanı", yol: `/yonetim/ilanlar/${gonderi_id}` } : null;
    case "itirazlar":
      return { ad: "İtiraz", yol: `/yonetim/itirazlar/${hedef_id}` };
    case "dogrulama_basvurulari":
      return { ad: "Başvuru", yol: `/yonetim/dogrulamalar/${hedef_id}` };
    case "profiller":
      return { ad: "Kullanıcı", yol: `/yonetim/kullanicilar/${hedef_id}` };
    default:
      return null;
  }
}

/** Gerekçenin yanındaki kısa bilgi: rolün ya da kararın adı. */
export function kayitAyrintisi({ ayrinti }: Pick<Kayit, "ayrinti">): string | null {
  const { rol, sonuc } = ayrintiSemasi.catch({}).parse(ayrinti);
  if (rol) return ROL_ETIKETI[rol];
  return sonuc ? ITIRAZ_SONUCU_ETIKETI[sonuc] : null;
}
