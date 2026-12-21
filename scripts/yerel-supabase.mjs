// Yerel Supabase'in adreslerini ve anahtarlarını `supabase status` çıktısından okur;
// hiçbirini dosyaya yazmaz.
import { spawnSync } from "node:child_process";

export function yerelSupabase() {
  const durum = spawnSync("npx", ["supabase", "status", "-o", "env"], { encoding: "utf8" });
  if (durum.status !== 0) {
    console.error("Yerel Supabase'e ulaşılamadı. Önce `npm run db:baslat` komutunu çalıştırın.");
    process.exit(1);
  }
  const degerler = {};
  for (const satir of durum.stdout.split("\n")) {
    const eslesme = /^([A-Z_]+)="?(.*?)"?$/.exec(satir.trim());
    if (eslesme) degerler[eslesme[1]] = eslesme[2];
  }
  const eksik = ["API_URL", "PUBLISHABLE_KEY", "SECRET_KEY"].filter((ad) => !degerler[ad]);
  if (eksik.length > 0) {
    console.error(`supabase status çıktısında eksik değer: ${eksik.join(", ")}`);
    process.exit(1);
  }
  return degerler;
}
