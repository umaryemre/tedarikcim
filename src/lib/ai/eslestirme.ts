import "server-only";
import { connection } from "next/server";
import { gonderileriOku } from "@/lib/gonderi/sorgular";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { hizSiniri } from "@/lib/yetki/hiz-siniri";
import type { Oturum } from "@/lib/yetki/oturum";
import { firmaNedeni, talepNedeni } from "./oneri-nedeni";
import { aramaVektoru, benzerlikAcik, enCok, vektorleriSonraTamamla, vektorleriTamamla } from "./vektor";

/** Yeni açılan ilanın vektörü için ilk görüntülemede beklenen süre. */
const HAZIRLIK_SURESI = 2_500;

type Istemci = Awaited<ReturnType<typeof sunucuIstemcisi>>;

/** Önerilen firmaların herkese açık bilgileri; RLS altında, tek sorguda okunur. */
async function firmalariOku(istemci: Istemci, idler: string[]) {
  if (idler.length === 0) return new Map<string, never>();
  const { data, error } = await istemci
    .from("firmalar")
    .select("id, ad, sehir, dogrulandi, puan_ortalamasi, puan_sayisi, tamamlanan_is_sayisi")
    .in("id", idler);
  if (error) throw new Error("Önerilen firmalar okunamadı.", { cause: error });
  return new Map(data.map((firma) => [firma.id, firma]));
}

type Firma = {
  id: string;
  ad: string;
  sehir: string;
  dogrulandi: boolean;
  puan_ortalamasi: number;
  puan_sayisi: number;
  tamamlanan_is_sayisi: number;
};
export type FirmaOnerisi = Firma & { neden: string; urunId: string | null };

type Eslesme = {
  firma_id: string;
  stok_urunu_id: string | null;
  kaynak: string;
  eslesen: string;
};

function onerileriKur(satirlar: Eslesme[], firmalar: Map<string, Firma>): FirmaOnerisi[] {
  return satirlar.flatMap(({ firma_id, stok_urunu_id, kaynak, eslesen }) => {
    const firma = firmalar.get(firma_id);
    return firma ? [{ ...firma, neden: firmaNedeni(kaynak, eslesen), urunId: stok_urunu_id }] : [];
  });
}

/**
 * "Bunu üreten ya da benzerini satan var mı?" Benzerlik servisi çalışmıyorsa ya da
 * kullanıcı çok sık aradıysa yalnızca sözcüklerle arar (`benzerlik: false`).
 */
export async function firmaAra(oturum: Oturum, metin: string) {
  const bekle = await hizSiniri("firma_ara", oturum.kullaniciId);
  const vektor = bekle ? null : await aramaVektoru(metin);
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase.rpc("firma_ara", {
    p_metin: metin,
    p_vektor: vektor ?? undefined,
  });
  if (error) throw new Error("Firma aranamadı.", { cause: error });
  vektorleriSonraTamamla();
  const firmalar = await firmalariOku(supabase, data.map(({ firma_id }) => firma_id));
  return { firmalar: onerileriKur(data, firmalar), benzerlik: vektor !== null, acik: benzerlikAcik(), bekle: bekle?.hata ?? null };
}

export type KapsamOnerisi = {
  /** Boşsa talebin tamamı. */
  parcaId: string | null;
  /** Kapsamın vektörü hesaplandı mı? Hesaplanmadıysa yalnızca sözcükler arandı. */
  hazir: boolean;
  /** Benzerlik araması kurulu mu? Kapalıysa beklemek sonucu değiştirmez. */
  acik: boolean;
  firmalar: FirmaOnerisi[];
};

/** Talebin her parçası (parçası yoksa tamamı) için firmalar. Yalnızca ilan sahibine satır döner. */
export async function talepOnerileri(gonderiId: string): Promise<KapsamOnerisi[]> {
  await connection();
  await enCok(HAZIRLIK_SURESI, vektorleriTamamla());
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase.rpc("talep_onerileri", { p_gonderi_id: gonderiId });
  if (error) throw new Error("Üretici önerileri okunamadı.", { cause: error });
  // İşlev, eşleşme çıkmayan kapsamda firma alanlarını boş döner; üretilen tür bunu bilmez.
  type Satir = { parca_id: string | null; hazir: boolean; firma_id: string | null };
  const satirlar: Satir[] = data;
  const eslesti = (satir: Satir): satir is Satir & Eslesme => satir.firma_id !== null;
  const firmalar = await firmalariOku(supabase, [
    ...new Set(satirlar.filter(eslesti).map(({ firma_id }) => firma_id)),
  ]);
  return [...Map.groupBy(satirlar, ({ parca_id }) => parca_id)].map(([parcaId, kapsam]) => ({
    parcaId,
    hazir: kapsam[0].hazir,
    acik: benzerlikAcik(),
    firmalar: onerileriKur(kapsam.filter(eslesti), firmalar),
  }));
}

/** Oturumdaki üretici ya da toptancıya uyan açık talepler, en uygunu önce. */
export async function uygunTalepler() {
  await connection();
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase.rpc("uygun_talepler");
  if (error) throw new Error("Uygun talepler okunamadı.", { cause: error });
  vektorleriSonraTamamla();
  const ilanlar = await gonderileriOku(data.map(({ gonderi_id }) => gonderi_id));
  return data.flatMap(({ gonderi_id, kaynak, benim, parca_adi }) => {
    const gonderi = ilanlar.get(gonderi_id);
    return gonderi ? [{ gonderi, neden: talepNedeni(kaynak, benim, parca_adi) }] : [];
  });
}
