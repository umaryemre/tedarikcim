import "server-only";
import { z } from "zod";
import type { Database } from "@/lib/supabase/veritabani";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { imlecYaz, type Imlec } from "./kurallar";

export type BasvuruDurumu = Database["public"]["Enums"]["basvuru_durumu"];

const SAYFA_BOYU = 20;

/** Kullanıcının en son başvurusu; yoksa null. */
export async function sonBasvuruOku(kullaniciId: string) {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("dogrulama_basvurulari")
    .select("id, durum, vergi_no, vergi_dairesi, ret_gerekcesi, karar_zamani, olusturulma")
    .eq("basvuran_id", kullaniciId)
    .order("olusturulma", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("Başvuru okunamadı.", { cause: error });
  return data;
}

const YONETICI_SUTUNLARI = `id, durum, vergi_no, vergi_dairesi, ret_gerekcesi, karar_zamani, olusturulma,
  firma:firmalar!inner(ad, sehir),
  basvuran:profiller!dogrulama_basvurulari_basvuran_id_fkey(id, ad_soyad)` as const;

/** Yöneticinin açtığı başvuru. Rolü sayfa denetler; RLS başkasına yalnızca kendi başvurusunu verir. */
export async function basvuruOku(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from("dogrulama_basvurulari")
    .select(YONETICI_SUTUNLARI)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Başvuru okunamadı.", { cause: error });
  return data;
}

/** Yönetici listesi, eskiden yeniye. RLS yönetici olmayana yalnızca kendi başvurusunu verir. */
export async function basvurulariListele(durum: BasvuruDurumu, imlec: Imlec | null) {
  const supabase = await sunucuIstemcisi();
  let sorgu = supabase
    .from("dogrulama_basvurulari")
    .select(YONETICI_SUTUNLARI)
    .eq("durum", durum)
    .order("olusturulma")
    .order("id")
    .limit(SAYFA_BOYU + 1);
  if (imlec) {
    sorgu = sorgu.or(
      `olusturulma.gt."${imlec.zaman}",and(olusturulma.eq."${imlec.zaman}",id.gt.${imlec.id})`,
    );
  }
  const { data, error } = await sorgu;
  if (error) throw new Error("Başvurular okunamadı.", { cause: error });

  const basvurular = data.slice(0, SAYFA_BOYU);
  const son = basvurular.at(-1);
  return {
    basvurular,
    sonraki:
      data.length > SAYFA_BOYU && son ? imlecYaz({ zaman: son.olusturulma, id: son.id }) : null,
  };
}
