// Firma aramasını örnek taleplerle ölçer ve sonuç tablosunu yazar: `npm run ai:olc`.
// Örnek veri (`npm run db:sifirla`) ve vektörler (`npm run ai:vektor`) hazır olmalıdır.
// "secim" kümesiyle model ve eşik seçildi. "sinama" kümesi, yetenek eşiği eklenmeden
// önce; "son" kümesi, bütün ayarlar bittikten sonra ilk kez ölçüldü.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { modeliYukle, vektorYaz } from "../src/lib/ai/vektor-modeli.ts";
import { yerelSupabase } from "./yerel-supabase.mjs";

const SINIR = 5;
const { API_URL, PUBLISHABLE_KEY, SECRET_KEY } = yerelSupabase();
const secenek = { auth: { persistSession: false } };
const yonetim = createClient(API_URL, SECRET_KEY, secenek);
const alici = createClient(API_URL, PUBLISHABLE_KEY, secenek);
const giris = await alici.auth.signInWithPassword({
  email: "demo.alici@ornek.tedarikcim.test",
  password: "Deneme1234!",
});
if (giris.error) throw giris.error;

const oku = async (sorgu) => {
  const { data, error } = await sorgu;
  if (error) throw error;
  return data;
};
const firmalar = await oku(yonetim.from("firmalar").select("id, sahip_id, aciklama"));
const urunler = await oku(yonetim.from("stok_urunleri").select("sahip_id, ad"));
const metni = new Map(
  firmalar.map(({ id, sahip_id, aciklama }) => [
    id,
    [aciklama, ...urunler.filter((urun) => urun.sahip_id === sahip_id).map(({ ad }) => ad)].join("\n"),
  ]),
);

const talepler = JSON.parse(readFileSync(new URL("../tests/degerlendirme/ornek-talepler.json", import.meta.url), "utf8"));
const vektorlestir = await modeliYukle(process.env.AI_MODEL_KLASORU || ".modeller");
const vektorler = await vektorlestir(talepler.map(({ talep }) => talep), "aranan");

const sureler = [];
async function ara(metin, vektor) {
  const bas = performance.now();
  const satirlar = await oku(alici.rpc("firma_ara", { p_metin: metin, p_vektor: vektor, p_sinir: SINIR }));
  sureler.push(performance.now() - bas);
  return satirlar;
}

const satirlar = [];
for (const [i, { kume, talep, beklenen }] of talepler.entries()) {
  const sonuc = {};
  for (const [ad, vektor] of [["birlesik", vektorYaz(vektorler[i])], ["metin", undefined]]) {
    const bulunan = await ara(talep, vektor);
    const sira = bulunan.findIndex(({ firma_id }) => beklenen.some((parca) => metni.get(firma_id).includes(parca)));
    sonuc[ad] = { sira: sira + 1, sayi: bulunan.length, ilk: bulunan[0]?.eslesen ?? "firma yok" };
  }
  satirlar.push({ kume, talep, beklenen, ...sonuc });
}

const yaz = ({ sira, sayi }, beklenen) =>
  beklenen.length > 0 ? (sira > 0 ? `${sira}.` : "yok") : sayi === 0 ? "firma yok ✓" : `${sayi} firma ✗`;
const BASLIK = { secim: "Seçim kümesi", sinama: "Sınama kümesi", son: "Son küme" };
for (const kume of Object.keys(BASLIK)) {
  const grup = satirlar.filter((satir) => satir.kume === kume);
  const olumlu = grup.filter(({ beklenen }) => beklenen.length > 0);
  const olumsuz = grup.filter(({ beklenen }) => beklenen.length === 0);
  console.log(`\n### ${BASLIK[kume]}\n`);
  console.log("| Ölçü | Vektör ve metin | Yalnızca metin |\n|---|---|---|");
  const olcu = (ad, liste, kosul) =>
    console.log(`| ${ad} | ${["birlesik", "metin"].map((tur) => `${liste.filter((s) => kosul(s[tur])).length}/${liste.length}`).join(" | ")} |`);
  olcu("Doğru firma ilk sırada", olumlu, ({ sira }) => sira === 1);
  olcu("Doğru firma ilk beşte", olumlu, ({ sira }) => sira > 0);
  olcu("Karşılığı olmayan aramada firma önerilmedi", olumsuz, ({ sayi }) => sayi === 0);
  console.log("\n| Talep | Vektör ve metin | Yalnızca metin | İlk önerinin dayanağı |\n|---|---|---|---|");
  for (const { talep, beklenen, birlesik, metin } of grup) {
    console.log(`| ${talep} | ${yaz(birlesik, beklenen)} | ${yaz(metin, beklenen)} | ${birlesik.ilk.replaceAll("|", "/")} |`);
  }
}
sureler.sort((a, b) => a - b);
console.log(`\nArama süresi (API dahil): ortanca ${sureler[sureler.length >> 1].toFixed(0)} ms, en uzun ${sureler.at(-1).toFixed(0)} ms.`);
