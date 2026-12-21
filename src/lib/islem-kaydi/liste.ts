import type { SupabaseClient } from "@supabase/supabase-js";
import { imlecYaz, type Imlec } from "@/lib/dogrulama/kurallar";
import type { Database } from "@/lib/supabase/veritabani";
import { gunSinirlari, type KayitFiltresi } from "./filtre";

type Istemci = SupabaseClient<Database>;

export const KAYIT_SAYFA_BOYU = 25;

const SUTUNLAR = `id, yapan_id, eylem, hedef_tablo, hedef_id, gerekce, ayrinti, olusturulma,
  yapan(id, ad_soyad)`;

/** İşlem kaydının bir sayfası, yeniden eskiye. RLS yönetici olmayana satır vermez. */
export async function kayitListesi(
  istemci: Istemci,
  { filtre, imlec }: { filtre: KayitFiltresi; imlec: Imlec | null },
) {
  const tablodan = () => istemci.from("islem_kaydi").select(SUTUNLAR);
  // İşlev islem_kaydi satırı döndürdüğü için iki sorgu aynı biçimdedir (bkz. akis.ts).
  const kisiden = () =>
    istemci.rpc("islem_kaydi_ara", { p_kisi: filtre.kisi }).select(SUTUNLAR) as unknown as ReturnType<
      typeof tablodan
    >;
  const { ilk, son: bitis } = gunSinirlari(filtre);
  let sorgu = (filtre.kisi ? kisiden() : tablodan())
    .order("olusturulma", { ascending: false })
    .order("id", { ascending: false })
    .limit(KAYIT_SAYFA_BOYU + 1);
  if (filtre.eylem) sorgu = sorgu.eq("eylem", filtre.eylem);
  if (ilk) sorgu = sorgu.gte("olusturulma", ilk);
  if (bitis) sorgu = sorgu.lt("olusturulma", bitis);
  if (imlec) {
    sorgu = sorgu
      .lte("olusturulma", imlec.zaman)
      .or(`olusturulma.lt."${imlec.zaman}",id.lt.${imlec.id}`);
  }
  const { data, error } = await sorgu;
  if (error) throw new Error("İşlem kaydı okunamadı.", { cause: error });

  const kayitlar = data.slice(0, KAYIT_SAYFA_BOYU);
  const son = kayitlar.at(-1);
  return {
    kayitlar,
    sonraki:
      data.length > KAYIT_SAYFA_BOYU && son
        ? imlecYaz({ zaman: son.olusturulma, id: son.id })
        : null,
  };
}

export type ListedekiKayit = Awaited<ReturnType<typeof kayitListesi>>["kayitlar"][number];

/** Tek bir kayıt hakkındaki son 20 işlem, yeniden eskiye. */
export async function hedefinKayitlari(istemci: Istemci, tablo: string, id: string) {
  const { data, error } = await istemci
    .from("islem_kaydi")
    .select(SUTUNLAR)
    .eq("hedef_tablo", tablo)
    .eq("hedef_id", id)
    .order("olusturulma", { ascending: false })
    .limit(20);
  if (error) throw new Error("İşlem kaydı okunamadı.", { cause: error });
  return data;
}
