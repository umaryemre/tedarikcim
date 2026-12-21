/** Ortam değişkenleri istek anında okunur; derleme anahtar gerektirmez. */
function gerekli(ad: string, deger: string | undefined): string {
  if (!deger) throw new Error(`${ad} tanımlı değil. .env.example dosyasına bakın.`);
  return deger;
}

// NEXT_PUBLIC_ değerleri derlemede yerine yazıldığı için adları açıkça geçer.
export function supabaseAdresi(): string {
  return gerekli("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
}

export function supabaseAcikAnahtari(): string {
  return gerekli(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

/**
 * Oturum çerezi yayında yalnızca https ile gider. Tarayıcıdaki canlı bağlantı belirteci
 * okuduğu için `httpOnly` olamaz; betik eklenmesine karşı içerik güvenlik kuralı vardır.
 */
export function cerezAyarlari() {
  return { secure: supabaseAdresi().startsWith("https:"), sameSite: "lax" as const, path: "/" };
}

/** Supabase bağlanmamış ortamda (ör. ayarsız önizleme) tanıtım sayfası yine açılabilsin diye. */
export function supabaseAyarliMi(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
