import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/veritabani";

export type Istemci = SupabaseClient<Database>;
export type Rol = Database["public"]["Enums"]["rol"];

function ortam(ad: string): string {
  const deger = process.env[ad];
  if (!deger) {
    // Sessizce atlamak yerine hata verilir: yetki testi çalışmadıysa sonuç yoktur.
    throw new Error(
      `${ad} tanımlı değil. Yetki testleri için \`npm run test:yetki\` komutunu kullanın ` +
        "(yerel Supabase açık olmalıdır).",
    );
  }
  return deger;
}

const SECENEKLER = { auth: { persistSession: false, autoRefreshToken: false } };

export const DENEME_PAROLASI = "Deneme1234!";
export const DEMO = {
  alici: "demo.alici@ornek.tedarikcim.test",
  uretici: "demo.uretici@ornek.tedarikcim.test",
  toptanci: "demo.toptanci@ornek.tedarikcim.test",
  yonetici: "demo.yonetici@ornek.tedarikcim.test",
} as const;

/** RLS'yi aşan sunucu istemcisi: yalnızca test kurulumu ve temizliği için. */
export function sunucu(): Istemci {
  return createClient<Database>(ortam("SUPABASE_URL"), ortam("SUPABASE_SECRET_KEY"), SECENEKLER);
}

/** Oturumsuz ziyaretçi. */
export function ziyaretci(): Istemci {
  return createClient<Database>(
    ortam("SUPABASE_URL"),
    ortam("SUPABASE_PUBLISHABLE_KEY"),
    SECENEKLER,
  );
}

/** E-posta ve parolayla oturum açmış kullanıcı istemcisi. */
export async function girisYap(email: string, parola = DENEME_PAROLASI): Promise<Istemci> {
  const istemci = ziyaretci();
  const { error } = await istemci.auth.signInWithPassword({ email, password: parola });
  if (error) throw new Error(`${email} oturum açamadı: ${error.message}`);
  return istemci;
}

export type Hesap = { id: string; email: string; istemci: Istemci };

const olusturulanlar: string[] = [];
const anlasmalar: string[] = [];

/** Geçici hesap açar; test sonunda `hesaplariSil` ile silinir (bağlı satırlar zincirleme gider). */
export async function hesapAc(
  rol: Rol | null,
  ekMeta: Record<string, unknown> = {},
): Promise<Hesap> {
  const admin = sunucu();
  const email = `test-${randomUUID()}@yetki.tedarikcim.test`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: DENEME_PAROLASI,
    email_confirm: true,
    user_metadata: { ad_soyad: "Test Kullanıcısı", ...(rol ? { rol } : {}), ...ekMeta },
  });
  if (error || !data.user) throw new Error(`Hesap açılamadı: ${error?.message}`);
  olusturulanlar.push(data.user.id);
  return { id: data.user.id, email, istemci: await girisYap(email) };
}

/** Bir hesaba sunucu yoluyla ek rol verir (yonetici dahil). */
export async function rolVer(kullaniciId: string, rol: Rol): Promise<void> {
  const { error } = await sunucu().from("kullanici_rolleri").insert({ kullanici_id: kullaniciId, rol });
  if (error) throw new Error(`Rol verilemedi: ${error.message}`);
}

/** Hesaba firma açar; `dogrulandi` yalnızca sunucu yoluyla verilebilir. */
export async function firmaAc(
  sahipId: string,
  dogrulandi = false,
  ad = "Test Üretim Ltd. Şti.",
): Promise<string> {
  const { data, error } = await sunucu()
    .from("firmalar")
    .insert({ sahip_id: sahipId, ad, sehir: "Bursa", dogrulandi })
    .select("id")
    .single();
  if (error) throw new Error(`Firma açılamadı: ${error.message}`);
  return data.id;
}

export async function hesaplariSil(): Promise<void> {
  const admin = sunucu();
  // Anlaşmalar hesaplardan önce silinir (hesap ve ilan silmeyi engellerler).
  while (anlasmalar.length > 0) {
    await admin.from("anlasmalar").delete().eq("id", anlasmalar.pop()!);
  }
  // Teklif kabulüyle açılan anlaşmalar.
  if (olusturulanlar.length > 0) {
    await admin.from("anlasmalar").delete().in("alici_id", olusturulanlar);
  }
  while (olusturulanlar.length > 0) {
    const id = olusturulanlar.pop()!;
    await admin.auth.admin.deleteUser(id);
  }
}

export async function ilanAc(
  sahipId: string,
  ek: Partial<Database["public"]["Tables"]["gonderiler"]["Insert"]> = {},
): Promise<string> {
  const { data, error } = await sunucu()
    .from("gonderiler")
    .insert({
      sahip_id: sahipId,
      tur: "uretim_talebi",
      baslik: "Test için 500 adet kumaş çanta",
      adet: 500,
      sehir: "İstanbul",
      ...ek,
    })
    .select("id")
    .single();
  if (error) throw new Error(`İlan açılamadı: ${error.message}`);
  return data.id;
}

export type AnlasmaKurulumu = {
  alici: Hesap;
  saglayici: Hesap;
  disari: Hesap;
  gonderiId: string;
  teklifId: string;
  anlasmaId: string;
};

/** Alıcı, sağlayıcı (üretici) ve ilgisiz üçüncü kişiyle bir anlaşma kurar. */
export async function anlasmaKur(): Promise<AnlasmaKurulumu> {
  const admin = sunucu();
  const alici = await hesapAc("alici");
  const saglayici = await hesapAc("uretici");
  const disari = await hesapAc("uretici");
  await firmaAc(saglayici.id, true);
  const gonderiId = await ilanAc(alici.id);
  const { data: teklif, error: teklifHata } = await admin
    .from("teklifler")
    .insert({
      gonderi_id: gonderiId,
      veren_id: saglayici.id,
      birim_fiyat_kurus: 12500,
      en_az_adet: 100,
      sure_gun: 21,
      durum: "kabul",
    })
    .select("id")
    .single();
  if (teklifHata) throw new Error(`Teklif açılamadı: ${teklifHata.message}`);
  const { data: anlasma, error: anlasmaHata } = await admin
    .from("anlasmalar")
    .insert({
      teklif_id: teklif.id,
      gonderi_id: gonderiId,
      alici_id: alici.id,
      saglayici_id: saglayici.id,
      adet: 500,
      birim_fiyat_kurus: 12500,
      kapora_orani: 30,
    })
    .select("id")
    .single();
  if (anlasmaHata) throw new Error(`Anlaşma açılamadı: ${anlasmaHata.message}`);
  anlasmalar.push(anlasma.id);
  return { alici, saglayici, disari, gonderiId, teklifId: teklif.id, anlasmaId: anlasma.id };
}
