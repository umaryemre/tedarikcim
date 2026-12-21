// Teslim belgelerindeki bağlantıları denetler: depo içi bağlantının gösterdiği dosya var mı,
// `--dis` verilirse dış adres (http/https) açılıyor mu.
//
//   npm run belge:baglanti            # depo içi bağlantılar (CI'da da çalışır)
//   npm run belge:baglanti -- --dis   # dış adresler de (internet ister)
//
// Denetlenen belgeler: README.md, PROJE_MAKALESI.md ve docs/ altındaki ilk düzey .md dosyaları.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** Metindeki bağlantılar: Markdown `[ad](hedef)` ve çıplak http(s) adresleri. Kod blokları atlanır. */
export function baglantilariBul(metin) {
  const kodsuz = metin.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  const bulunan = new Set();
  for (const [, hedef] of kodsuz.matchAll(/\]\(([^)\s]+)\)/g)) bulunan.add(hedef);
  for (const [adres] of kodsuz.matchAll(/(?<!\()https?:\/\/[^\s)<>|`"]+/g)) bulunan.add(adres.replace(/[.,;:]+$/, ""));
  return [...bulunan];
}

/** Depo içi bağlantıları denetler; bulunamayanları döner. */
export function yerelBaglantilariDenetle(dosya, metin, kok) {
  const eksik = [];
  for (const hedef of baglantilariBul(metin)) {
    if (/^(https?:|mailto:|#)/.test(hedef)) continue;
    const yol = decodeURIComponent(hedef.split("#")[0]);
    if (!yol) continue;
    const tam = yol.startsWith("/") ? join(kok, yol) : resolve(dirname(dosya), yol);
    if (!existsSync(tam)) eksik.push({ dosya: relative(kok, dosya), hedef });
  }
  return eksik;
}

export function belgeler(kok) {
  const docs = join(kok, "docs");
  return [
    join(kok, "README.md"),
    join(kok, "PROJE_MAKALESI.md"),
    ...readdirSync(docs)
      .filter((ad) => ad.endsWith(".md"))
      .map((ad) => join(docs, ad)),
  ];
}

async function disAdresDenetle(adres) {
  try {
    const yanit = await fetch(adres, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(15_000) });
    return yanit.status < 400 ? null : `HTTP ${yanit.status}`;
  } catch (hata) {
    return hata?.cause?.code ?? hata?.name ?? "istek başarısız";
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const kok = join(dirname(fileURLToPath(import.meta.url)), "..");
  const dis = process.argv.includes("--dis");
  let hata = 0;
  let sayi = 0;
  for (const dosya of belgeler(kok)) {
    const metin = readFileSync(dosya, "utf8");
    sayi += baglantilariBul(metin).length;
    for (const { hedef } of yerelBaglantilariDenetle(dosya, metin, kok)) {
      console.log(`  ✗ ${relative(kok, dosya)}: ${hedef} bulunamadı`);
      hata++;
    }
    if (!dis) continue;
    for (const adres of baglantilariBul(metin).filter((h) => /^https?:/.test(h))) {
      // Yer tutucu ve yerel adresler denetlenmez.
      if (/localhost|127\.0\.0\.1|<|example|alan-adi|alan\.adi/.test(adres)) continue;
      const sorun = await disAdresDenetle(adres);
      if (sorun) {
        console.log(`  ✗ ${relative(kok, dosya)}: ${adres} (${sorun})`);
        hata++;
      }
    }
  }
  console.log(`${sayi} bağlantı denetlendi${dis ? " (dış adresler dahil)" : ""}: ${hata} sorun.`);
  process.exit(hata ? 1 : 0);
}
