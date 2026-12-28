// Ana sayfa, akış, ilan ayrıntısı, karşılaştırma ve sipariş ekranını Lighthouse ile telefon
// ayarında ölçer. Yalnızca yerel ortam içindir; örnek veri yüklü olmalıdır.
//
//   npm install --no-save lighthouse@13.9.1
//   npm run build && npx next start -p 3013
//   node scripts/lighthouse-olc.mjs [http://localhost:3013] [tekrar]
//
// LH_EKRAN=Sipariş verilirse yalnızca o ekran ölçülür.
// LH_YAVASLATMA=devtools verilirse yavaş ağ hesaplanmaz, gerçekten uygulanır.
// LH_RAPOR=dosya.json verilirse son ölçümlerin ham sonucu da yazılır.
//
// Lighthouse bilerek projenin bağımlılığı değildir. Her sayfanın ortancası yazılır.
import { writeFileSync } from "node:fs";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import lighthouse from "lighthouse";
import puppeteer from "puppeteer-core";
import { yerelSupabase } from "./yerel-supabase.mjs";

const taban = process.argv[2] ?? "http://localhost:3013";
const tekrar = Number(process.argv[3] ?? 3);
const { API_URL, PUBLISHABLE_KEY, SECRET_KEY } = yerelSupabase();
const alan = "@ornek.tedarikcim.test";

const cerezler = [];
const alici = createServerClient(API_URL, PUBLISHABLE_KEY, {
  cookies: { getAll: () => [], setAll: (yeniler) => cerezler.push(...yeniler) },
});
const giris = await alici.auth.signInWithPassword({ email: `demo.alici${alan}`, password: "Deneme1234!" });
if (giris.error) throw giris.error;
const kullanici = giris.data.user.id;

// Ölçülecek kayıtlar: teklif almış bir talep ve (yoksa kabul ederek açılan) bir sipariş.
const yonetim = createClient(API_URL, SECRET_KEY, { auth: { persistSession: false } });
const anlasmaBul = () =>
  yonetim.from("anlasmalar").select("id").eq("alici_id", kullanici).order("olusturulma").limit(1).single();
let anlasma = await anlasmaBul();
const talepler = await yonetim
  .from("gonderiler")
  .select("id, gonderi_gorselleri(id), teklifler!teklifler_gonderi_id_fkey!inner(id, guncellenme)")
  .eq("sahip_id", kullanici)
  .eq("durum", "yayinda")
  .eq("teklifler.durum", "beklemede")
  .order("id")
  .limit(50);
if (talepler.error) throw talepler.error;
const [talep, digeri] = talepler.data.sort((a, b) => b.teklifler.length - a.teklifler.length);
if (!anlasma.data) {
  const { id, guncellenme } = digeri.teklifler[0];
  const kabul = await alici.rpc("teklif_kabul", { p_teklif_id: id, p_surum: guncellenme });
  if (kabul.error) throw kabul.error;
  anlasma = await anlasmaBul();
}

const sayfalar = [
  ["Ana sayfa", "/"],
  ["Akış", "/akis"],
  ["İlan ayrıntısı", `/gonderi/${talep.id}`],
  ["Karşılaştırma", `/gonderi/${talep.id}/teklifler`],
  ["Sipariş", `/anlasmalar/${anlasma.data.id}`],
];

const tarayici = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
const ortanca = (degerler) => degerler.toSorted((a, b) => a - b)[Math.floor(degerler.length / 2)];
const eksikler = new Map();
const raporlar = {};

console.log("| Ekran | Performans | Erişilebilirlik | En iyi uygulama | LCP (sn) | CLS | TBT (ms) | JS (KB) |");
console.log("|---|---|---|---|---|---|---|---|");
for (const [ad, yol] of sayfalar.filter(([ad]) => ad.includes(process.env.LH_EKRAN ?? ""))) {
  const olcumler = [];
  for (let i = 0; i < tekrar; i++) {
    const sayfa = await tarayici.newPage();
    await sayfa.setCookie(
      ...cerezler.map(({ name, value }) => ({ name, value, url: taban, sameSite: "Lax" })),
    );
    // Oturum çerezi kalsın diye depo temizliği kapalıdır; önbellek elle boşaltılır.
    const cdp = await sayfa.createCDPSession();
    await cdp.send("Network.clearBrowserCache");
    const { lhr } = await lighthouse(
      taban + yol,
      {
        onlyCategories: ["performance", "accessibility", "best-practices"],
        disableStorageReset: true,
        // "devtools": ağ ve işlemci gerçekten yavaşlatılır; "simulate" (varsayılan) hesaplar.
        throttlingMethod: process.env.LH_YAVASLATMA ?? "simulate",
      },
      undefined,
      sayfa,
    );
    await sayfa.close();
    if (new URL(lhr.finalDisplayedUrl).pathname !== yol) throw new Error(`${yol} açılmadı: ${lhr.finalDisplayedUrl}`);
    const js = lhr.audits["network-requests"].details.items
      .filter(({ resourceType }) => resourceType === "Script")
      .reduce((toplam, { transferSize }) => toplam + transferSize, 0);
    olcumler.push({ lhr, js });
    raporlar[ad] = lhr;
    for (const { id, score, scoreDisplayMode, title } of Object.values(lhr.audits)) {
      const sorun = score !== null && score < 0.9 && ["binary", "metricSavings"].includes(scoreDisplayMode);
      if (sorun) eksikler.set(`${ad}: ${id}`, title);
    }
    for (const { node, score } of lhr.audits["layout-shifts"]?.details?.items ?? []) {
      if (score > 0.01) eksikler.set(`${ad}: kayma ${score.toFixed(3)}`, node?.snippet ?? "?");
    }
  }
  const deger = (sec) => ortanca(olcumler.map(sec));
  const puan = (k) => Math.round(deger(({ lhr }) => lhr.categories[k].score) * 100);
  const olcu = (k) => deger(({ lhr }) => lhr.audits[k].numericValue);
  console.log(
    `| ${ad} | ${puan("performance")} | ${puan("accessibility")} | ${puan("best-practices")} | ` +
      `${(olcu("largest-contentful-paint") / 1000).toFixed(2)} | ${olcu("cumulative-layout-shift").toFixed(3)} | ` +
      `${Math.round(olcu("total-blocking-time"))} | ${Math.round(deger(({ js }) => js) / 1024)} |`,
  );
}
if (process.env.LH_RAPOR) writeFileSync(process.env.LH_RAPOR, JSON.stringify(raporlar));
await tarayici.close();
if (eksikler.size > 0) {
  console.log("\nGeçmeyen denetimler:");
  for (const [anahtar, baslik] of eksikler) console.log(`- ${anahtar} – ${baslik}`);
}
