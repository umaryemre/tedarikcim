"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { alanHatasi, formVerisi, hatayiYaz, type Sonuc } from "@/lib/form/sonuc";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { cokDeneme } from "@/lib/yetki/bekleme";
import { baglantiAdresi, hizSiniri } from "@/lib/yetki/hiz-siniri";
import { oturumOku } from "@/lib/yetki/oturum";
import { baslangicYolu, guvenliYol } from "@/lib/yetki/yollar";
import {
  girisSemasi,
  kayitSemasi,
  onaySemasi,
  parolaIstegiSemasi,
  yeniParolaSemasi,
} from "./sema";


export async function kayitOl(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  const girdi = kayitSemasi.safeParse(formVerisi(form, ["roller"]));
  if (!girdi.success) return alanHatasi(girdi.error);
  const { ad_soyad, eposta, parola, roller } = girdi.data;

  try {
    const bekle = await hizSiniri("kayit", eposta);
    if (bekle) return bekle;
    const supabase = await sunucuIstemcisi();
    const { error } = await supabase.auth.signUp({
      email: eposta,
      password: parola,
      options: { data: { ad_soyad, roller } },
    });
    if (error?.code === "weak_password") {
      return {
        tamam: false,
        hata: "Bu parola kolay tahmin edilir.",
        alanHatalari: { parola: "Daha uzun ya da daha az bilinen bir parola yazın." },
      };
    }
    // Bu iki hata yalnızca kayıtlı e-postada oluşur; kullanıcıya fark ettirilmez.
    if (error && !["user_already_exists", "over_email_send_rate_limit"].includes(error.code ?? "")) {
      return hatayiYaz("kayit", error);
    }
  } catch (hata) {
    return hatayiYaz("kayit", hata);
  }
  return {
    tamam: true,
    veri:
      "Bu adresle yeni bir hesap açılabiliyorsa onay bağlantısını gönderdik. E-postanızı açıp bağlantıya tıklayın. Birkaç dakika içinde gelmezse istenmeyen klasörüne bakın ya da giriş yapmayı deneyin.",
  };
}

export async function girisYap(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  const girdi = girisSemasi.safeParse(formVerisi(form));
  if (!girdi.success) return alanHatasi(girdi.error);
  const { eposta, parola, donus } = girdi.data;

  let hedef: string;
  try {
    const bekle =
      (await hizSiniri("giris", `${eposta} ${await baglantiAdresi()}`)) ??
      (await hizSiniri("giris_eposta", eposta));
    if (bekle) return bekle;
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase.auth.signInWithPassword({ email: eposta, password: parola });
    if (error?.code === "invalid_credentials") {
      return { tamam: false, hata: "E-posta ya da parola hatalı." };
    }
    // Auth sunucusu bunu yalnızca parola doğruysa söyler; hesap varlığı sızmaz.
    if (error?.code === "email_not_confirmed") {
      return {
        tamam: false,
        hata: "E-posta adresiniz henüz onaylanmamış. Size gönderdiğimiz bağlantıya tıklayın; bulamıyorsanız kayıt formunu aynı adresle yeniden gönderin.",
      };
    }
    if (error) return error.status === 429 ? cokDeneme() : hatayiYaz("giris", error);

    const { data: roller } = await supabase
      .from("kullanici_rolleri")
      .select("rol")
      .eq("kullanici_id", data.user.id);
    hedef = guvenliYol(donus, baslangicYolu((roller ?? []).map(({ rol }) => rol)));
  } catch (hata) {
    return hatayiYaz("giris", hata);
  }
  revalidatePath("/", "layout");
  redirect(hedef);
}

export async function cikisYap(): Promise<void> {
  const supabase = await sunucuIstemcisi();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) hatayiYaz("cikis", error);
  revalidatePath("/", "layout");
  redirect("/giris");
}

export async function parolaBaglantisiIste(
  _onceki: Sonuc | null,
  form: FormData,
): Promise<Sonuc> {
  const girdi = parolaIstegiSemasi.safeParse(formVerisi(form));
  if (!girdi.success) return alanHatasi(girdi.error);

  try {
    const bekle = await hizSiniri("parola", girdi.data.eposta);
    if (bekle) return bekle;
    const supabase = await sunucuIstemcisi();
    const { error } = await supabase.auth.resetPasswordForEmail(girdi.data.eposta);
    // Hata yalnızca kayıtlı adreste oluşabileceği için yanıt değişmez.
    if (error) hatayiYaz("parola-sifirla", error);
  } catch (hata) {
    return hatayiYaz("parola-sifirla", hata);
  }
  return {
    tamam: true,
    veri: "Bu adresle bir hesap varsa parola yenileme bağlantısını gönderdik. Bağlantı 1 saat geçerlidir.",
  };
}

/** E-postadaki bağlantıyı onaylar. Düğmeyle çalışır: posta tarayıcıları bağlantıyı tüketemez. */
export async function baglantiyiOnayla(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  const gecersiz: Sonuc = {
    tamam: false,
    hata: "Bağlantının süresi dolmuş ya da bağlantı daha önce kullanılmış. Yeni bir bağlantı isteyin.",
  };
  const girdi = onaySemasi.safeParse(formVerisi(form));
  if (!girdi.success) return gecersiz;

  try {
    const bekle = await hizSiniri("onay", girdi.data.token_hash);
    if (bekle) return bekle;
    const supabase = await sunucuIstemcisi();
    const { error } = await supabase.auth.verifyOtp(girdi.data);
    if (error) {
      return error.status !== undefined && error.status < 500 ? gecersiz : hatayiYaz("onay", error);
    }
  } catch (hata) {
    return hatayiYaz("onay", hata);
  }
  revalidatePath("/", "layout");
  redirect(girdi.data.type === "recovery" ? "/parola-sifirla/yeni" : "/profil");
}

export async function parolayiYenile(_onceki: Sonuc | null, form: FormData): Promise<Sonuc> {
  const yeniBaglanti = "Bu bağlantı artık geçerli değil. Yeni bir parola yenileme bağlantısı isteyin.";
  let hedef: string;
  try {
    const oturum = await oturumOku();
    if (!oturum) return { tamam: false, hata: yeniBaglanti };
    const girdi = yeniParolaSemasi.safeParse(formVerisi(form));
    if (!girdi.success) return alanHatasi(girdi.error);

    const supabase = await sunucuIstemcisi();
    const { error } = await supabase.auth.updateUser({ password: girdi.data.parola });
    if (error?.code === "same_password") {
      return {
        tamam: false,
        hata: "Yeni parola eskisiyle aynı.",
        alanHatalari: { parola: "Eskisinden farklı bir parola yazın." },
      };
    }
    if (error?.code === "weak_password") {
      return {
        tamam: false,
        hata: "Bu parola kolay tahmin edilir.",
        alanHatalari: { parola: "Daha uzun ya da daha az bilinen bir parola yazın." },
      };
    }
    // Oturum sıfırlama bağlantısıyla açılmadıysa Auth sunucusu eski parolayı ister.
    if (error && error.status !== undefined && error.status < 500) {
      return { tamam: false, hata: yeniBaglanti };
    }
    if (error) return hatayiYaz("yeni-parola", error);

    // Parola değişince diğer cihazlardaki oturumlar kapanır.
    const { error: cikisHatasi } = await supabase.auth.signOut({ scope: "others" });
    if (cikisHatasi) hatayiYaz("yeni-parola-oturumlar", cikisHatasi);
    hedef = baslangicYolu(oturum.roller);
  } catch (hata) {
    return hatayiYaz("yeni-parola", hata);
  }
  revalidatePath("/", "layout");
  redirect(hedef);
}
