import "server-only";
import { rolVarMi, type Oturum } from "@/lib/yetki/oturum";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { yonetimIstemcisi } from "@/lib/supabase/yonetim";
import { gunlukKota, saglayici } from "./ayarlar";
import type { Kullanim } from "./saglayici";

export type AiDurumu = {
  acik: boolean;
  /** Bugün kalan öneri hakkı; okunamadıysa null. */
  kalan: number | null;
};

/** İlan formunun yapay zekâ bölümü. Yalnızca alıcıya açıktır; hata formu engellemez. */
export async function aiDurumuOku(oturum: Oturum): Promise<AiDurumu | undefined> {
  if (!rolVarMi(oturum, "alici") || oturum.aski) return undefined;
  if (!saglayici()) return { acik: false, kalan: null };
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase.rpc("ai_kullanilan_hak", {
    p_kullanici_id: oturum.kullaniciId,
  });
  if (error) console.error("[ai-kota] okunamadı", { code: error.code });
  return { acik: true, kalan: error ? null : Math.max(0, gunlukKota() - data) };
}

/** Bir hak ayırır ve kullanım kaydının kimliğini döner; hak kalmadıysa null döner. */
export async function hakAl(
  kullaniciId: string,
  islem: "talep" | "parca",
  model: string,
): Promise<string | null> {
  const { data, error } = await yonetimIstemcisi().rpc("ai_hakki_al", {
    p_kullanici_id: kullaniciId,
    p_islem: islem,
    p_model: model,
    p_kota: gunlukKota(),
  });
  if (error) throw new Error("Öneri hakkı denetlenemedi.", { cause: error });
  return data;
}

/** Kaydı kapatır ve kalan hakkı döner. Yazılamazsa öneri yine gösterilir. */
export async function kullanimiYaz(
  kullaniciId: string,
  id: string,
  durum: "tamam" | "hata" | "iptal",
  { girdi, onbellek, cikti }: Kullanim,
): Promise<number> {
  const istemci = yonetimIstemcisi();
  const { error } = await istemci
    .from("ai_kullanimi")
    .update({ durum, girdi_token: girdi, onbellek_token: onbellek, cikti_token: cikti })
    .eq("id", id);
  const { data, error: okumaHatasi } = await istemci.rpc("ai_kullanilan_hak", {
    p_kullanici_id: kullaniciId,
  });
  if (error || okumaHatasi) {
    console.error("[ai-kullanim] yazılamadı", { code: (error ?? okumaHatasi)?.code });
  }
  return Math.max(0, gunlukKota() - (data ?? 0));
}
