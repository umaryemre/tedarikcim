// Yetki testlerini çalıştırır. Yerel Supabase açık olmalıdır (`npm run db:baslat`).
import { spawnSync } from "node:child_process";
import { yerelSupabase } from "./yerel-supabase.mjs";

const degerler = yerelSupabase();

const sonuc = spawnSync(
  "npx",
  ["vitest", "run", "--config", process.env.VITEST_AYARI ?? "vitest.yetki.config.mts", ...process.argv.slice(2)],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      SUPABASE_URL: degerler.API_URL,
      SUPABASE_PUBLISHABLE_KEY: degerler.PUBLISHABLE_KEY,
      SUPABASE_SECRET_KEY: degerler.SECRET_KEY,
    },
  },
);

process.exit(sonuc.status ?? 1);
