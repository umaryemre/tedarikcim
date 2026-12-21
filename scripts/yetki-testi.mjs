// Yetki testlerini çalıştırır. Yerel Supabase açık olmalıdır (`npm run db:baslat`).
// Adresleri ve anahtarları `supabase status` çıktısından okur; hiçbirini dosyaya yazmaz.
import { spawnSync } from "node:child_process";

const durum = spawnSync("npx", ["supabase", "status", "-o", "env"], {
  encoding: "utf8",
});

if (durum.status !== 0) {
  console.error(
    "Yerel Supabase'e ulaşılamadı. Önce `npm run db:baslat` komutunu çalıştırın.",
  );
  process.exit(1);
}

const degerler = {};
for (const satir of durum.stdout.split("\n")) {
  const eslesme = /^([A-Z_]+)="?(.*?)"?$/.exec(satir.trim());
  if (eslesme) degerler[eslesme[1]] = eslesme[2];
}

const gerekli = ["API_URL", "PUBLISHABLE_KEY", "SECRET_KEY"];
const eksik = gerekli.filter((ad) => !degerler[ad]);
if (eksik.length > 0) {
  console.error(`supabase status çıktısında eksik değer: ${eksik.join(", ")}`);
  process.exit(1);
}

const sonuc = spawnSync(
  "npx",
  ["vitest", "run", "--config", "vitest.yetki.config.mts", ...process.argv.slice(2)],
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
