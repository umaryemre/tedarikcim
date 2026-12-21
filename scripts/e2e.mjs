// Uçtan uca testleri çalıştırır. Yerel Supabase açık olmalıdır (`npm run db:baslat`).
// Adresler ve anahtarlar `supabase status` çıktısından okunur, dosyaya yazılmaz.
// Uygulama 3100 portunda derlenip açılır; o portta çalışan sunucu varsa o kullanılır.
import { spawnSync } from "node:child_process";
import { yerelSupabase } from "./yerel-supabase.mjs";

const degerler = yerelSupabase();

const sonuc = spawnSync("npx", ["playwright", "test", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: degerler.API_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: degerler.PUBLISHABLE_KEY,
    SUPABASE_SECRET_KEY: degerler.SECRET_KEY,
    // Arama internete çıkmaz, yalnızca sözcüklerle çalışır. Claude anahtarı verilmez: öneri kapalıdır.
    AI_VEKTOR: "kapali",
    ANTHROPIC_API_KEY: "",
    E2E_SUPABASE_URL: degerler.API_URL,
    E2E_SECRET_KEY: degerler.SECRET_KEY,
    E2E_POSTA_URL: degerler.MAILPIT_URL ?? degerler.INBUCKET_URL ?? "http://127.0.0.1:54324",
  },
});

process.exit(sonuc.status ?? 1);
