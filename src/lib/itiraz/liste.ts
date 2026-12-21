import type { SupabaseClient } from "@supabase/supabase-js";
import { imlecYaz, type Imlec } from "@/lib/dogrulama/kurallar";
import type { ListedekiMesaj } from "@/lib/mesaj/liste";
import type { Database } from "@/lib/supabase/veritabani";

export const ITIRAZ_SAYFA_BOYU = 20;
export const YAZISMA_SAYFA_BOYU = 50;

const ITIRAZ_SUTUNLARI = `id, anlasma_id, acan_id, neden, gerekce, ek_yolu, yanit, yanit_ek_yolu,
  yanit_zamani, durum, sonuc, karar, karar_zamani, olusturulma` as const;

/** Anlaşmanın itirazları, yeniden eskiye. Siparişi durdurmayan (olaysız) satır gelmez. */
export async function anlasmaItirazlari(istemci: SupabaseClient<Database>, anlasmaId: string) {
  const { data, error } = await istemci
    .from("itirazlar")
    .select(ITIRAZ_SUTUNLARI)
    .eq("anlasma_id", anlasmaId)
    .not("olay_id", "is", null)
    .order("olusturulma", { ascending: false })
    .limit(20);
  if (error) throw new Error("İtirazlar okunamadı.", { cause: error });
  return data;
}

export type Itiraz = Awaited<ReturnType<typeof anlasmaItirazlari>>[number];

export type ItirazBolumu = "bekleyen" | "kararli";

/** Yönetici listesi: bekleyenler eskiden yeniye, karara bağlananlar yeniden eskiye. */
export async function itirazListesi(
  istemci: SupabaseClient<Database>,
  { bolum, imlec }: { bolum: ItirazBolumu; imlec: Imlec | null },
) {
  const bekleyen = bolum === "bekleyen";
  const sutun = bekleyen ? "olusturulma" : "karar_zamani";
  let sorgu = istemci
    .from("itirazlar")
    .select(
      `id, neden, durum, sonuc, acan_id, olusturulma, karar_zamani,
       anlasma:anlasmalar!inner(baslik, tur, alici_id, alici_ad, saglayici_ad)`,
    )
    .not("olay_id", "is", null)
    .order(sutun, { ascending: bekleyen })
    .order("id", { ascending: bekleyen })
    .limit(ITIRAZ_SAYFA_BOYU + 1);
  sorgu = bekleyen
    ? sorgu.neq("durum", "karara_baglandi")
    : sorgu.eq("durum", "karara_baglandi");
  if (imlec) {
    const yon = bekleyen ? "gt" : "lt";
    sorgu = sorgu.or(
      `${sutun}.${yon}."${imlec.zaman}",and(${sutun}.eq."${imlec.zaman}",id.${yon}.${imlec.id})`,
    );
  }
  const { data, error } = await sorgu;
  if (error) throw new Error("İtirazlar okunamadı.", { cause: error });

  const itirazlar = data.slice(0, ITIRAZ_SAYFA_BOYU);
  const son = itirazlar.at(-1);
  const zaman = son && (bekleyen ? son.olusturulma : son.karar_zamani);
  return {
    itirazlar,
    sonraki: data.length > ITIRAZ_SAYFA_BOYU && zaman ? imlecYaz({ zaman, id: son.id }) : null,
  };
}

export type ListedekiItiraz = Awaited<ReturnType<typeof itirazListesi>>["itirazlar"][number];

/**
 * Yöneticinin okuduğu yazışma, eskiden yeniye. Mesajlar yöneticiye yalnızca bu
 * işlevle verilir; her çağrı işlem kaydına yazılır.
 */
export async function itirazYazismasi(
  istemci: SupabaseClient<Database>,
  { itirazId, imlec }: { itirazId: string; imlec: Imlec | null },
) {
  const { data, error } = await istemci.rpc("itiraz_yazismasi", {
    p_itiraz_id: itirazId,
    ...(imlec ? { p_zaman: imlec.zaman, p_id: imlec.id } : {}),
  });
  if (error) throw new Error("Yazışma okunamadı.", { cause: error });

  const mesajlar: ListedekiMesaj[] = data.slice(0, YAZISMA_SAYFA_BOYU);
  const son = mesajlar.at(-1);
  return {
    mesajlar: mesajlar.toReversed(),
    sonraki:
      data.length > YAZISMA_SAYFA_BOYU && son
        ? imlecYaz({ zaman: son.olusturulma, id: son.id })
        : null,
  };
}
