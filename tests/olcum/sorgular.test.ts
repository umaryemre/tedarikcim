import { afterAll, expect, it } from "vitest";
import { anlasmaAyrintisi, anlasmaListesi } from "@/lib/anlasma/liste";
import { bildirimListesi, okunmamisSayisi } from "@/lib/bildirim/liste";
import { akisSayfasi } from "@/lib/gonderi/akis";
import { katalogSayfasi } from "@/lib/stok/katalog";
import { karsilastirma, verilenTeklifler } from "@/lib/teklif/liste";
import { DEMO, girisYap, sunucu, ziyaretci, type Istemci } from "../yetki/yardimci";

/** Uygulamanın kendi sorguları, RLS altında, büyük veriyle (scripts/buyuk-veri.sql). */
const SINIR_MS = 200;
const TEKRAR = 7;
const satirlar: string[] = [];

const kimlik = async (istemci: Istemci) => (await istemci.auth.getUser()).data.user!.id;
const alici = await girisYap(DEMO.alici);
const uretici = await girisYap(DEMO.uretici);
const toptanci = await girisYap(DEMO.toptanci);
const yonetici = await girisYap(DEMO.yonetici);
const [aliciId, ureticiId, toptanciId] = await Promise.all([alici, uretici, toptanci].map(kimlik));
const admin = sunucu();
const { data: anlasma } = await admin.from("anlasmalar").select("id, gonderi_id").eq("alici_id", aliciId).limit(1).single();
const { data: kategori } = await admin.from("kategoriler").select("id").order("sira").limit(1).single();

const bas = { imlec: null };
const eski = { zaman: new Date(Date.now() - 250 * 86_400_000).toISOString(), id: "00000000-0000-4000-8000-000000000000" };

const SORGULAR: [string, () => PromiseLike<unknown>][] = [
  ["Akış, ziyaretçi", () => akisSayfasi(ziyaretci(), bas)],
  ["Akış, üretici", () => akisSayfasi(uretici, bas)],
  ["Akış, 250 gün eski sayfa", () => akisSayfasi(uretici, { imlec: eski })],
  ["Akış, tür + kategori + sayı", () => akisSayfasi(uretici, { ...bas, tur: "toptan_alim", kategoriId: kategori!.id, say: true })],
  ["Akış, doğrulanmış firma + sayı", () => akisSayfasi(uretici, { ...bas, dogrulanmis: true, say: true })],
  ["Arama: yaygın sözcük + sayı", () => akisSayfasi(uretici, { ...bas, ara: "adet", say: true })],
  ["Arama: seyrek sözcük + sayı", () => akisSayfasi(uretici, { ...bas, ara: "yükselen masa", say: true })],
  ["İlanlarım", () => akisSayfasi(alici, { ...bas, sahipId: aliciId })],
  ["Karşılaştırma", () => karsilastirma(alici, anlasma!.gonderi_id)],
  ["Tekliflerim", () => verilenTeklifler(toptanci, { ...bas, verenId: toptanciId })],
  ["Anlaşmalarım", () => anlasmaListesi(alici, { kullaniciId: aliciId, konum: null })],
  ["Sipariş ayrıntısı", () => anlasmaAyrintisi(alici, anlasma!.id)],
  ["Stok kataloğu", () => katalogSayfasi(ziyaretci(), bas)],
  ["Ürünlerim", () => katalogSayfasi(toptanci, { ...bas, sahipId: toptanciId, pasifler: true })],
  ["Bildirimler", () => bildirimListesi(alici, { ...bas, kullaniciId: aliciId })],
  ["Okunmamış sayısı", () => okunmamisSayisi(alici, aliciId)],
  ["Firma arama (sözcük)", () => uretici.rpc("firma_ara", { p_metin: "plastik kapak" }).throwOnError()],
  ["Size uygun, üretici", () => uretici.rpc("uygun_talepler").throwOnError()],
  ["Size uygun, toptancı", () => toptanci.rpc("uygun_talepler").throwOnError()],
  ["Yönetim özeti", () => yonetici.rpc("yonetim_ozeti").throwOnError()],
  ["Kullanıcı arama", () => yonetici.rpc("kullanici_ara", { p_metin: "demir" }).throwOnError()],
];

// Başarılı koşuda vitest günlüğü kısaltabilir; tablo doğrudan yazılır.
afterAll(() => {
  process.stdout.write(`${["| Sorgu | Ortanca (ms) | En uzun (ms) |", "|---|---|---|", ...satirlar].join("\n")}\n`);
});

it.each(SORGULAR)("%s", { timeout: 60_000 }, async (ad, sorgu) => {
  const sureler: number[] = [];
  for (let i = 0; i < TEKRAR; i++) {
    const bas = performance.now();
    await sorgu();
    sureler.push(performance.now() - bas);
  }
  sureler.sort((a, b) => a - b);
  const ortanca = sureler[Math.floor(TEKRAR / 2)];
  satirlar.push(`| ${ad} | ${ortanca.toFixed(0)} | ${sureler.at(-1)!.toFixed(0)} |`);
  expect(ureticiId).toBeTruthy();
  expect(ortanca).toBeLessThan(SINIR_MS);
});
