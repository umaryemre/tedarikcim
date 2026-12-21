import type { SupabaseClient } from "@supabase/supabase-js";
import { imlecOku, imlecYaz, type Imlec } from "@/lib/dogrulama/kurallar";
import type { Database } from "@/lib/supabase/veritabani";

export const ANLASMA_SAYFA_BOYU = 20;
/** Ekranda gösterilen en yeni olay ve kapora kaydı sınırı. */
export const EN_COK_OLAY = 100;

/**
 * Listenin iki bölümü vardır: önce kullanıcıyı bekleyenler, sonra diğerleri.
 * İmleç hangi bölümde kalındığını da taşır: `b_<imleç>` ya da `d_<imleç>`.
 */
export type ListeImleci = { bolum: "bekleyen" | "diger"; imlec: Imlec };

export function listeImleciYaz({ bolum, imlec }: ListeImleci): string {
  return `${bolum === "bekleyen" ? "b" : "d"}_${imlecYaz(imlec)}`;
}

export function listeImleciOku(deger: unknown): ListeImleci | null {
  if (typeof deger !== "string" || !/^[bd]_/.test(deger)) return null;
  const imlec = imlecOku(deger.slice(2));
  return imlec && { bolum: deger[0] === "b" ? "bekleyen" : "diger", imlec };
}

/** Kullanıcının taraf olduğu anlaşmalar; bekleyenler önde, içlerinde yeniden eskiye. */
export async function anlasmaListesi(
  istemci: SupabaseClient<Database>,
  { kullaniciId, konum }: { kullaniciId: string; konum: ListeImleci | null },
) {
  const bolumOku = async (bolum: ListeImleci["bolum"], sinir: number) => {
    let sorgu = istemci
      .from("anlasmalar")
      .select(
        `id, tur, baslik, parca_ad, adet, durum, numune, alici_id, alici_ad, saglayici_ad, sira_kimde,
         birim_fiyat_kurus, kalip_maliyeti_kurus, numune_ucreti_kurus, olusturulma`,
      )
      .order("olusturulma", { ascending: false })
      .order("id", { ascending: false })
      .limit(sinir);
    sorgu =
      bolum === "bekleyen"
        ? sorgu.eq("sira_kimde", kullaniciId)
        : sorgu
            // Yönetici bütün anlaşmaları okuyabilir; liste yine yalnızca kendisininkidir.
            .or(`alici_id.eq.${kullaniciId},saglayici_id.eq.${kullaniciId}`)
            .or(`sira_kimde.is.null,sira_kimde.neq.${kullaniciId}`);
    if (konum?.bolum === bolum) {
      const { zaman, id } = konum.imlec;
      sorgu = sorgu.lte("olusturulma", zaman).or(`olusturulma.lt."${zaman}",id.lt.${id}`);
    }
    const { data, error } = await sorgu;
    if (error) throw new Error("Anlaşmalar okunamadı.", { cause: error });
    return data;
  };

  const sinir = ANLASMA_SAYFA_BOYU + 1;
  const bekleyen = konum?.bolum === "diger" ? [] : await bolumOku("bekleyen", sinir);
  const kalan = sinir - bekleyen.length;
  const satirlar = kalan > 0 ? [...bekleyen, ...(await bolumOku("diger", kalan))] : bekleyen;

  const anlasmalar = satirlar.slice(0, ANLASMA_SAYFA_BOYU);
  const son = anlasmalar.at(-1);
  return {
    anlasmalar,
    sonraki:
      satirlar.length > ANLASMA_SAYFA_BOYU && son
        ? listeImleciYaz({
            bolum: son.sira_kimde === kullaniciId ? "bekleyen" : "diger",
            imlec: { zaman: son.olusturulma, id: son.id },
          })
        : null,
  };
}

export type ListedekiAnlasma = Awaited<ReturnType<typeof anlasmaListesi>>["anlasmalar"][number];

/**
 * Anlaşma, olayları ve kapora kayıtları tek sorguda; olaylar yeniden eskiye.
 * Olaya bağlı olmayan kapora kaydı siparişin parçası değildir, gelmez.
 * Göremeyene null döner.
 */
export async function anlasmaAyrintisi(istemci: SupabaseClient<Database>, id: string) {
  const { data, error } = await istemci
    .from("anlasmalar")
    .select(
      `id, gonderi_id, teklif_id, tur, baslik, talep_aciklamasi, parca_ad, parca_aciklamasi, adet, durum, numune,
       alici_id, alici_ad, saglayici_id, saglayici_ad, birim_fiyat_kurus, kalip_maliyeti_kurus,
       numune_ucreti_kurus, kapora_orani, kapora_tutari_kurus, puan_bitis, olusturulma,
       guncellenme, teklif:teklifler(sure_gun, not_metni, kalip_maliyeti_kurus, numune_ucreti_kurus),
       olaylar:anlasma_olaylari(id, onceki_durum, yeni_durum, yapan_id, aciklama, olusturulma),
       kaporalar:kapora_kayitlari(id, tutar_kurus, gonderim_tarihi, dekont_yolu, onaylandi,
         ulasmadi_zamani, olusturulma)`,
    )
    .eq("id", id)
    .not("kaporalar.olay_id", "is", null)
    .order("olusturulma", { referencedTable: "olaylar", ascending: false })
    .limit(EN_COK_OLAY, { referencedTable: "olaylar" })
    .order("olusturulma", { referencedTable: "kaporalar", ascending: false })
    .limit(EN_COK_OLAY, { referencedTable: "kaporalar" })
    .maybeSingle();
  if (error) throw new Error("Anlaşma okunamadı.", { cause: error });
  return data;
}

export type AnlasmaAyrintisi = NonNullable<Awaited<ReturnType<typeof anlasmaAyrintisi>>>;
