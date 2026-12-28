// Örnek ilanların ve stok ürünlerinin fotoğraflarını yükler.
//
//   npm run ornek:gorsel -- --yerel   # yerel Supabase
//   npm run ornek:gorsel -- --canli   # `supabase link` ile bağlı canlı proje
//
// Fotoğraflar ve hangi kayda ait oldukları: supabase/ornek-gorseller/liste.json.
// Kaynak ve lisansları: docs/GORSELLER.md.
//
// Kayıt, kimlikle değil sahibi (…@ornek.tedarikcim.test) ve başlığıyla bulunur; örnek
// veri yeniden yüklenince kimlikler değişse de aynı komut yeter. Tekrar çalıştırılabilir:
// dosya yolu sahip, başlık ve fotoğraftan türetilir, yerinde duran kayda dokunulmaz.
// Kullanıcının kendi yüklediği görsel değiştirilmez.
//
// Gizli anahtar ekrana ya da dosyaya yazılmaz. Canlıda Supabase komut satırından okunur;
// istenirse CANLI_SUPABASE_URL ve CANLI_GIZLI_ANAHTAR ortam değişkenleriyle verilir.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { yerelSupabase } from "./yerel-supabase.mjs";

const KOK = join(dirname(fileURLToPath(import.meta.url)), "..");
const KLASOR = join(KOK, "supabase", "ornek-gorseller");
const ORNEK_ALAN = "@ornek.tedarikcim.test";
/** Betiğin yüklediği dosyaların adı bununla başlar; başka görseller böyle ayırt edilir. */
export const ON_EK = "04e60000";

/** `<sahip>/<uuid>.jpg`: aynı kayıt ve fotoğraf için hep aynı yol (saf). */
export function gorselYolu(sahipId, baslik, icerik) {
  const ozet = createHash("sha256").update(`${sahipId}\n${baslik}\n`).update(icerik).digest("hex");
  const parca = (bas, son) => ozet.slice(bas, son);
  return `${sahipId}/${ON_EK}-${parca(0, 4)}-4${parca(4, 7)}-8${parca(7, 10)}-${parca(10, 22)}.jpg`;
}

export const betikGorseliMi = (yol) => yol.split("/")[1]?.startsWith(`${ON_EK}-`) ?? false;

/** Kayıt başına ne yapılacağı (saf): yerinde duran ve kullanıcının koyduğu görsele dokunulmaz. */
export function karar(simdiki, istenen) {
  if (simdiki === istenen) return "ayni";
  if (simdiki && !betikGorseliMi(simdiki)) return "kullanicinin";
  return "yukle";
}

function dur(ileti) {
  console.error(ileti);
  process.exit(1);
}

function canliSupabase() {
  const { CANLI_SUPABASE_URL: adres, CANLI_GIZLI_ANAHTAR: anahtar } = process.env;
  if (adres && anahtar) return { adres, anahtar };
  const dosya = join(KOK, "supabase", ".temp", "project-ref");
  if (!existsSync(dosya)) dur("Bağlı canlı proje yok. Önce: npx supabase link --project-ref <proje-kimliği>");
  const proje = readFileSync(dosya, "utf8").trim();
  if (!/^[a-z0-9]{20}$/.test(proje)) dur("supabase/.temp/project-ref beklenen biçimde değil.");
  const sonuc = spawnSync(
    "npx",
    ["supabase", "projects", "api-keys", `--remote=${proje}`, "--reveal", "-o", "json"],
    { encoding: "utf8", cwd: KOK },
  );
  let anahtarlar = [];
  try {
    const cikti = JSON.parse(sonuc.stdout);
    anahtarlar = Array.isArray(cikti) ? cikti : (cikti.keys ?? cikti.api_keys ?? []);
  } catch {
    // Aşağıdaki ileti yeter; komutun çıktısı anahtar içerebileceği için yazılmaz.
  }
  // Yeni gizli anahtar (sb_secret_…) varsa o, yoksa eski service_role anahtarı.
  const gizli =
    anahtarlar.find(({ api_key: deger }) => /^sb_secret_[\w-]{20,}$/.test(deger ?? ""))?.api_key ??
    anahtarlar.find(({ name }) => name === "service_role")?.api_key;
  if (!gizli) {
    dur(
      "Canlı gizli anahtar okunamadı. `npx supabase login` yapın ya da CANLI_SUPABASE_URL ve " +
        "CANLI_GIZLI_ANAHTAR değişkenlerini `read -s` ile verin.",
    );
  }
  return { adres: `https://${proje}.supabase.co`, anahtar: gizli };
}

async function ornekHesaplar(istemci) {
  const idler = [];
  for (let page = 1; ; page++) {
    const { data, error } = await istemci.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error("Hesaplar okunamadı.", { cause: error });
    idler.push(...data.users.filter(({ email }) => email?.endsWith(ORNEK_ALAN)).map(({ id }) => id));
    if (data.users.length < 1000) return idler;
  }
}

const sonucuAl = ({ data, error }, ne) => {
  if (error) throw new Error(`${ne}: ${error.message}`);
  return data;
};

async function yukle(istemci, depoAdi, yol, icerik) {
  const depo = istemci.storage.from(depoAdi);
  sonucuAl(await depo.upload(yol, icerik, { contentType: "image/jpeg", upsert: true }), yol);
}

async function calistir(istemci) {
  const liste = JSON.parse(readFileSync(join(KLASOR, "liste.json"), "utf8"));
  const icerikler = new Map(liste.map(({ dosya }) => [dosya, readFileSync(join(KLASOR, dosya))]));
  const fotograf = (alan) =>
    new Map(liste.flatMap((oge) => (oge[alan] ?? []).map((ad) => [ad, icerikler.get(oge.dosya)])));
  const sahipler = await ornekHesaplar(istemci);
  if (sahipler.length === 0) dur("Örnek hesap yok. Önce örnek veriyi yükleyin.");

  const ilanlar = sonucuAl(
    await istemci
      .from("gonderiler")
      .select("id, sahip_id, ad:baslik, gorseller:gonderi_gorselleri(id, yol, sira)")
      .in("sahip_id", sahipler)
      .order("olusturulma")
      .limit(1000),
    "İlanlar okunamadı",
  ).map((ilan) => ({ ...ilan, simdiki: ilan.gorseller.toSorted((a, b) => a.sira - b.sira)[0] }));
  const urunler = sonucuAl(
    await istemci
      .from("stok_urunleri")
      .select("id, sahip_id, ad, gorsel_yolu")
      .in("sahip_id", sahipler)
      .order("olusturulma")
      .limit(1000),
    "Ürünler okunamadı",
  ).map((urun) => ({ ...urun, simdiki: urun.gorsel_yolu && { yol: urun.gorsel_yolu } }));

  const turler = [
    {
      ad: "İlan",
      depo: "gonderi-gorselleri",
      kayitlar: ilanlar,
      fotograflar: fotograf("ilanlar"),
      async yaz({ id, simdiki }, yol) {
        const tablo = istemci.from("gonderi_gorselleri");
        // `yol` sunucu yetkisiyle de değişmez sayılır; eski satır silinir, yenisi eklenir.
        if (simdiki) sonucuAl(await tablo.delete().eq("id", simdiki.id), "Eski görsel silinemedi");
        sonucuAl(
          await tablo.insert({ gonderi_id: id, yol, sira: simdiki?.sira ?? 0 }),
          "Görsel kaydedilemedi",
        );
      },
    },
    {
      ad: "Stok ürünü",
      depo: "urun-gorselleri",
      kayitlar: urunler,
      fotograflar: fotograf("urunler"),
      async yaz({ id }, yol) {
        sonucuAl(
          await istemci.from("stok_urunleri").update({ gorsel_yolu: yol }).eq("id", id),
          "Görsel kaydedilemedi",
        );
      },
    },
  ];

  let eksik = 0;
  for (const { ad, depo, kayitlar, fotograflar, yaz } of turler) {
    const sayac = { yukle: 0, ayni: 0, kullanicinin: 0 };
    const islenen = new Set();
    for (const kayit of kayitlar) {
      const icerik = fotograflar.get(kayit.ad);
      const anahtar = `${kayit.sahip_id}\n${kayit.ad}`;
      if (!icerik || islenen.has(anahtar)) {
        if (!kayit.simdiki) {
          eksik++;
          console.log(`  fotoğrafı yok: ${ad} "${kayit.ad}"`);
        }
        continue;
      }
      islenen.add(anahtar);
      const yol = gorselYolu(kayit.sahip_id, kayit.ad, icerik);
      const ne = karar(kayit.simdiki?.yol, yol);
      sayac[ne]++;
      if (ne !== "yukle") continue;
      await yukle(istemci, depo, yol, icerik);
      await yaz(kayit, yol);
      if (kayit.simdiki) await istemci.storage.from(depo).remove([kayit.simdiki.yol]);
    }
    console.log(
      `${ad}: ${sayac.yukle} yüklendi, ${sayac.ayni} zaten vardı, ${sayac.kullanicinin} kullanıcının görseli korundu.`,
    );
  }
  if (eksik > 0) console.log(`${eksik} kayıt fotoğrafsız (listede eşleşen başlık yok).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const hedef = process.argv[2];
  if (hedef !== "--yerel" && hedef !== "--canli") {
    dur("Hedefi yazın: --yerel ya da --canli");
  }
  let baglanti;
  if (hedef === "--yerel") {
    const { API_URL, SECRET_KEY } = yerelSupabase();
    baglanti = { adres: API_URL, anahtar: SECRET_KEY };
  } else {
    baglanti = canliSupabase();
  }
  console.log(`Hedef: ${baglanti.adres}`);
  await calistir(
    createClient(baglanti.adres, baglanti.anahtar, { auth: { persistSession: false } }),
  ).catch((hata) => dur(`Yüklenemedi. ${hata.message}\nAynı komut yeniden çalıştırılabilir.`));
}
