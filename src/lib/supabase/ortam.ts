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

/** Supabase bağlanmamış ortamda (ör. ayarsız önizleme) tanıtım sayfası yine açılabilsin diye. */
export function supabaseAyarliMi(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
