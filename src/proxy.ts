import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cerezAyarlari, supabaseAcikAnahtari, supabaseAdresi, supabaseAyarliMi } from "@/lib/supabase/ortam";
import { kanonikAdres } from "@/lib/yetki/kanonik";
import { KORUNAN_YOLLAR, OTURUMSUZ_YOLLAR } from "@/lib/yetki/yollar";

/**
 * Oturum çerezini yeniler ve oturumsuz ziyaretçiyi girişe yönlendirir.
 * Asıl yetki denetimi burada değil, sayfada ve sunucu işlemindedir.
 */
export async function proxy(istek: NextRequest) {
  // www ve http istekleri tek adrese kalıcı yönlenir (docs/YAYIN.md).
  const kanonik = kanonikAdres(
    {
      yol: istek.nextUrl.pathname,
      sorgu: istek.nextUrl.search,
      host: istek.headers.get("host"),
      protokol: istek.headers.get("x-forwarded-proto"),
    },
    process.env.NEXT_PUBLIC_SITE_URL,
  );
  if (kanonik) return NextResponse.redirect(kanonik, 308);

  let yanit = NextResponse.next({ request: istek });
  if (!supabaseAyarliMi()) return yanit;

  const supabase = createServerClient(supabaseAdresi(), supabaseAcikAnahtari(), {
    cookieOptions: cerezAyarlari(),
    cookies: {
      getAll: () => istek.cookies.getAll(),
      setAll: (yeniler, basliklar) => {
        for (const { name, value } of yeniler) istek.cookies.set(name, value);
        yanit = NextResponse.next({ request: istek });
        for (const { name, value, options } of yeniler) yanit.cookies.set(name, value, options);
        // Yenilenen çerezi taşıyan yanıt ara belleğe alınmamalıdır.
        for (const [ad, deger] of Object.entries(basliklar)) yanit.headers.set(ad, deger);
      },
    },
  });

  const yol = istek.nextUrl.pathname;
  const yonlendir = (hedef: URL) => {
    const sonuc = NextResponse.redirect(hedef);
    for (const cerez of yanit.cookies.getAll()) sonuc.cookies.set(cerez);
    sonuc.headers.set("Cache-Control", "private, no-store");
    return sonuc;
  };

  if (OTURUMSUZ_YOLLAR.includes(yol)) {
    // Silinmiş hesabın geçerli görünen belirteciyle döngü oluşmasın diye
    // burada kullanıcı Auth sunucusundan doğrulanır.
    const { data } = await supabase.auth.getUser();
    return data.user ? yonlendir(new URL("/akis", istek.url)) : yanit;
  }

  const { data, error } = await supabase.auth.getClaims();
  const korunan = KORUNAN_YOLLAR.some((on) => yol === on || yol.startsWith(`${on}/`));
  // Sunucu işlemi (form gönderimi) yönlendirilmez: işlem oturumu kendisi denetler ve
  // "Oturumunuz kapanmış" iletisi döner. Yönlendirme formu hata ekranına düşürüp
  // yazılanları kaybettiriyordu (Faz 14).
  const sunucuIslemi = istek.method === "POST" && istek.headers.has("next-action");
  // Auth sunucusuna ulaşılamadıysa yönlendirilmez; sayfa hata halini gösterir.
  if (korunan && !sunucuIslemi && !data && !error) {
    const hedef = new URL("/giris", istek.url);
    hedef.searchParams.set("donus", yol);
    return yonlendir(hedef);
  }
  return yanit;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)"],
};
