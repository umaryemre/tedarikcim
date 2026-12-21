"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  ALAN_HATASI,
  alanHatasi,
  formVerisi,
  hatayiYaz,
  OTURUM_YOK,
  type Sonuc,
} from "@/lib/form/sonuc";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { islemOturumu, rolVarMi } from "@/lib/yetki/oturum";
import { askiSemasi, GEREKCE_KISA, ilanKarariSemasi, urunKaldirmaSemasi } from "./sema";

const OTURUMSUZ: Sonuc<never> = { tamam: false, hata: OTURUM_YOK };
const YETKISIZ: Sonuc<never> & { tamam: false } = { tamam: false, hata: "Bu işlemi yalnızca yönetici yapabilir." };

/** Yönetici işlevlerinin hata kodlarını Türkçe sonuca çevirir. */
function kararHatasi(eylem: string, kod: string, yetkisiz: string, degismis: string, hata: unknown): Sonuc<never> {
  if (kod === "42501") return { tamam: false, hata: yetkisiz };
  if (kod === "YN001") return { tamam: false, hata: degismis };
  if (kod === "AN003") {
    return { tamam: false, hata: ALAN_HATASI, alanHatalari: { gerekce: GEREKCE_KISA } };
  }
  return hatayiYaz(eylem, hata);
}

/**
 * İlanı yayından kaldırır ya da şikâyetlerini yersiz bulur. Yöneticinin oturumuyla
 * çağrılan veritabanı işlevi yetkiyi yeniden denetler; bildirimleri ve işlem kaydını yazar.
 */
export async function ilanKarariVer(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    if (!rolVarMi(oturum, "yonetici")) return YETKISIZ;
    const girdi = ilanKarariSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const { gonderi_id, karar, son, gerekce } = girdi.data;

    const supabase = await sunucuIstemcisi();
    const { error } =
      karar === "kaldir"
        ? await supabase.rpc("ilan_kaldir", { p_gonderi_id: gonderi_id, p_gerekce: gerekce })
        : await supabase.rpc("sikayetleri_yersiz_bul", {
            p_gonderi_id: gonderi_id,
            p_son: son!,
            p_gerekce: gerekce,
          });
    if (error) {
      return kararHatasi(
        "ilan-karar",
        error.code,
        "Bu kararı siz veremezsiniz. Kendi ilanınızın şikâyetine başka bir yönetici bakmalıdır.",
        "İlan ya da şikâyetleri siz bakarken değişti. Sayfayı yenileyin.",
        error,
      );
    }
    hedef = `/yonetim/ilanlar/${gonderi_id}?sonuc=${karar}`;
  } catch (hata) {
    return hatayiYaz("ilan-karar", hata);
  }
  // Akış, teklifler, ilanın kendisi ve bildirim sayısı birlikte değişir.
  revalidatePath("/", "layout");
  redirect(hedef);
}

/** Tek bir stok ürününü katalogdan kaldırır; kural ve kayıt ilan kaldırmayla aynıdır. */
export async function urunKaldir(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    if (!rolVarMi(oturum, "yonetici")) return YETKISIZ;
    const girdi = urunKaldirmaSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const { urun_id, gerekce } = girdi.data;

    const supabase = await sunucuIstemcisi();
    const { error } = await supabase.rpc("urun_kaldir", { p_urun_id: urun_id, p_gerekce: gerekce });
    if (error) {
      return kararHatasi(
        "urun-kaldir",
        error.code,
        YETKISIZ.hata,
        "Ürün siz bakarken değişti ya da zaten kaldırılmış. Sayfayı yenileyin.",
        error,
      );
    }
    hedef = `/stok/${urun_id}?sonuc=kaldirildi`;
  } catch (hata) {
    return hatayiYaz("urun-kaldir", hata);
  }
  revalidatePath("/", "layout");
  redirect(hedef);
}

/** Hesabı askıya alır ya da yeniden açar. */
export async function hesapAskisiDegistir(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  let hedef: string;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return OTURUMSUZ;
    if (!rolVarMi(oturum, "yonetici")) return YETKISIZ;
    const girdi = askiSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);
    const { kullanici_id, askida, gerekce } = girdi.data;

    const supabase = await sunucuIstemcisi();
    const { error } = await supabase.rpc("hesap_askisi", {
      p_kullanici_id: kullanici_id,
      p_askida: askida,
      p_gerekce: gerekce,
    });
    if (error) {
      return kararHatasi(
        "hesap-askisi",
        error.code,
        "Yönetici hesabı askıya alınamaz.",
        "Hesabın durumu siz bakarken değişti. Sayfayı yenileyin.",
        error,
      );
    }
    hedef = `/yonetim/kullanicilar/${kullanici_id}?sonuc=${askida ? "askida" : "acildi"}`;
  } catch (hata) {
    return hatayiYaz("hesap-askisi", hata);
  }
  revalidatePath("/", "layout");
  redirect(hedef);
}
