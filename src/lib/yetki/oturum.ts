import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ASKIDA_KODU } from "@/lib/form/sonuc";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import type { Database } from "@/lib/supabase/veritabani";

export type Rol = Database["public"]["Enums"]["rol"];

export type Oturum = {
  kullaniciId: string;
  eposta: string;
  adSoyad: string;
  telefon: string | null;
  roller: Rol[];
  /** Hesap askıdaysa ne zaman ve neden alındığı. */
  aski: { zaman: string; gerekce: string } | null;
};

/**
 * Oturumdaki kullanıcıyı ve rollerini veritabanından okur; istek başına bir
 * kez çalışır. Oturum yoksa null döner, sunucuya ulaşılamazsa hata fırlatır.
 */
export const oturumOku = cache(async (): Promise<Oturum | null> => {
  // Supabase istemcisi saati okur; ön yüklemede değil, yalnızca gerçek istekte çalışsın.
  await connection();
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    const oturumYok =
      error.name === "AuthSessionMissingError" ||
      (error.status !== undefined && error.status >= 400 && error.status < 500 && error.status !== 429);
    if (oturumYok) return null;
    throw new Error("Oturum bilgisi okunamadı.", { cause: error });
  }

  const { data: profil, error: profilHatasi } = await supabase
    .from("profiller")
    .select("ad_soyad, telefon, askiya_alinma, aski_gerekcesi, kullanici_rolleri(rol)")
    .eq("id", data.user.id)
    .single();
  if (profilHatasi) throw new Error("Profil okunamadı.", { cause: profilHatasi });

  return {
    kullaniciId: data.user.id,
    eposta: data.user.email ?? "",
    adSoyad: profil.ad_soyad,
    telefon: profil.telefon,
    roller: profil.kullanici_rolleri.map(({ rol }) => rol),
    aski: profil.askiya_alinma
      ? { zaman: profil.askiya_alinma, gerekce: profil.aski_gerekcesi ?? "" }
      : null,
  };
});

/** Sayfa için oturum ister; yoksa girişe yönlendirir. */
export async function oturumIste(donus: string): Promise<Oturum> {
  const oturum = await oturumOku();
  if (!oturum) redirect(`/giris?donus=${encodeURIComponent(donus)}`);
  return oturum;
}

/**
 * Yazma yapan sunucu işlemi için oturum. Askıdaki hesapta hata fırlatır; işlemin
 * `hatayiYaz` çağrısı bunu kullanıcıya anlatan sonuca çevirir. Aynı engel
 * veritabanındaki `askida_engelle` tetikleyicisinde de vardır.
 */
export async function islemOturumu(): Promise<Oturum | null> {
  const oturum = await oturumOku();
  if (oturum?.aski) throw Object.assign(new Error("Hesap askıda."), { code: ASKIDA_KODU });
  return oturum;
}

/** Kullanıcının verilen rollerden en az birini taşıyıp taşımadığını söyler. */
export function rolVarMi(oturum: Oturum, ...roller: Rol[]): boolean {
  return roller.some((rol) => oturum.roller.includes(rol));
}
