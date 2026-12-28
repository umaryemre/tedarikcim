import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  anlasmaKur,
  firmaAc,
  hesapAc,
  hesaplariSil,
  rolVer,
  sunucu,
  ziyaretci,
  type Istemci,
} from "./yardimci";

/*
 * Bütün tablolar × dört rol ve oturumsuz ziyaretçi. Tablo listesi veritabanından okunur:
 * yeni tablo eklenince kendiliğinden denetlenir ve burada sınıflandırılması gerekir.
 * Her deneme, hesabın hiçbir ilgisi olmayan bir kaydın kimliğiyle yapılır.
 */
const admin = sunucu();

/** İlgisiz kişinin de okuyabildiği tablolar (yayındaki, herkese açık kayıtlar). */
const HERKESE_ACIK = [
  "firmalar",
  "fiyat_kademeleri",
  "gonderi_gorselleri",
  "gonderi_parcalari",
  "gonderiler",
  "kategoriler",
  "puanlar",
  "stok_urunleri",
];
/** Yöneticinin başkasına ait kaydı okuyabildiği tablolar; yazışma ve bildirim yoktur. */
const YONETICI_OKUR = [
  "anlasma_olaylari",
  "anlasmalar",
  "dogrulama_basvurulari",
  "ilan_sikayetleri",
  "islem_kaydi",
  "itirazlar",
  "kapora_kayitlari",
  "kullanici_rolleri",
  "profiller",
  "teklifler",
];
const KIMSE_OKUMAZ = ["ai_kullanimi", "arama_kayitlari", "bildirimler", "hiz_sinirlari", "mesajlar", "sohbetler", "teklif_istekleri"];

type Tablo = "gonderiler"; // Ad çalışma anında belirlenir; tür denetimi için biri seçilir.
let tablolar: string[] = [];
const kayit = new Map<string, string>();
const kisiler = new Map<string, Istemci>([["ziyaretci", ziyaretci()]]);

beforeAll(async () => {
  const [k, ...hesaplar] = await Promise.all([
    anlasmaKur(),
    hesapAc("alici"),
    hesapAc("uretici"),
    hesapAc("toptanci"),
    hesapAc(null),
  ]);
  const [alici, uretici, toptanci, yonetici] = hesaplar;
  await rolVer(yonetici.id, "yonetici");
  for (const [ad, hesap] of Object.entries({ alici, uretici, toptanci, yonetici })) kisiler.set(ad, hesap.istemci);

  const yanit = await fetch(`${process.env.SUPABASE_URL}/rest/v1/`, {
    headers: { apikey: process.env.SUPABASE_SECRET_KEY!, Accept: "application/openapi+json" },
  });
  const { definitions } = (await yanit.json()) as { definitions: Record<string, unknown> };
  tablolar = Object.keys(definitions).sort();

  // Örnek veride bulunmayan kayıtlar.
  const { data: firma } = await admin.from("firmalar").select("id").eq("sahip_id", k.saglayici.id).single().throwOnError();
  const sohbet = await k.alici.istemci.rpc("sohbet_ac", { p_teklif_id: k.teklifId }).throwOnError();
  await k.alici.istemci
    .from("mesajlar")
    .insert({ id: randomUUID(), sohbet_id: sohbet.data as string, gonderen_id: k.alici.id, icerik: "Merhaba" })
    .throwOnError();
  await k.alici.istemci
    .from("kapora_kayitlari")
    .insert({ anlasma_id: k.anlasmaId, gonderen_id: k.alici.id, tutar_kurus: 100, gonderim_tarihi: "2026-01-01" })
    .throwOnError();
  await k.alici.istemci
    .from("itirazlar")
    .insert({ anlasma_id: k.anlasmaId, acan_id: k.alici.id, gerekce: "Ürünler sözleşmeye uymuyor." })
    .throwOnError();
  await k.disari.istemci
    .from("ilan_sikayetleri")
    .insert({ gonderi_id: k.gonderiId, sikayet_eden_id: k.disari.id, neden: "yaniltici" })
    .throwOnError();
  await admin.from("anlasma_olaylari").insert({ anlasma_id: k.anlasmaId, yeni_durum: "anlasildi", yapan_id: k.alici.id }).throwOnError();
  await admin.from("gonderi_gorselleri").insert({ gonderi_id: k.gonderiId, yol: `${k.alici.id}/${randomUUID()}.png`, sira: 0 }).throwOnError();
  await admin.from("gonderi_parcalari").insert({ gonderi_id: k.gonderiId, ad: "Gövde", adet: 1 }).throwOnError();
  await admin.from("teklif_istekleri").insert({ gonderi_id: k.gonderiId, firma_id: firma.id }).throwOnError();
  await admin.rpc("ai_hakki_al", { p_kullanici_id: k.alici.id, p_islem: "talep", p_model: "test", p_kota: 5 }).throwOnError();
  await admin.rpc("hiz_siniri_dene", { p_anahtar: `test:${randomUUID()}`, p_sinir: 1, p_saniye: 60 }).throwOnError();
  await admin
    .from("dogrulama_basvurulari")
    .insert({ firma_id: firma.id, basvuran_id: k.saglayici.id, vergi_no: "1234567890", vergi_dairesi: "Bursa", levha_yolu: `${k.saglayici.id}/x.pdf` })
    .throwOnError();
  await admin.from("anlasmalar").update({ durum: "tamamlandi" }).eq("id", k.anlasmaId).throwOnError();
  for (const [veren, alan] of [[k.alici, k.saglayici], [k.saglayici, k.alici]]) {
    await veren.istemci
      .from("puanlar")
      .insert({ anlasma_id: k.anlasmaId, puanlayan_id: veren.id, puanlanan_id: alan.id, puan: 5 })
      .throwOnError();
  }
  await firmaAc(k.disari.id);

  // Her tablodan, denenen hesapların hiçbirine ait olmayan görünür bir kayıt.
  const secim: Record<string, [string, string]> = {
    gonderiler: ["id", k.gonderiId],
    gonderi_parcalari: ["gonderi_id", k.gonderiId],
    gonderi_gorselleri: ["gonderi_id", k.gonderiId],
    profiller: ["id", k.alici.id],
    kullanici_rolleri: ["kullanici_id", k.alici.id],
    puanlar: ["anlasma_id", k.anlasmaId],
    teklifler: ["id", k.teklifId],
    bildirimler: ["kullanici_id", k.saglayici.id],
  };
  for (const tablo of tablolar) {
    let sorgu = admin.from(tablo as Tablo).select("id");
    if (secim[tablo]) sorgu = sorgu.eq(secim[tablo][0] as "id", secim[tablo][1]);
    const { data } = await sorgu.limit(1).throwOnError();
    if (data?.[0]) kayit.set(tablo, data[0].id);
  }
});
afterAll(async () => {
  await admin.from("hiz_sinirlari").delete().like("anahtar", "test:%");
  await hesaplariSil();
});

describe("rol matrisi", () => {
  it("bütün tablolar sınıflandırılmıştır ve denenecek bir kaydı vardır", () => {
    expect(tablolar).toEqual([...HERKESE_ACIK, ...YONETICI_OKUR, ...KIMSE_OKUMAZ].sort());
    expect(tablolar.filter((tablo) => !kayit.has(tablo))).toEqual([]);
  });

  it.each(["ziyaretci", "alici", "uretici", "toptanci", "yonetici"])(
    "%s, başkasının kaydında yalnızca izin verileni okur",
    async (kim) => {
      for (const tablo of tablolar) {
        const { data, error } = await kisiler.get(kim)!.from(tablo as Tablo).select("id").eq("id", kayit.get(tablo)!);
        const okur = HERKESE_ACIK.includes(tablo) || (kim === "yonetici" && YONETICI_OKUR.includes(tablo));
        if (okur) expect(data, `${kim} ${tablo} ${error?.message}`).toHaveLength(1);
        else expect(error ? error.code : data, `${kim} ${tablo}`).toEqual(error ? "42501" : []);
      }
    },
  );

  it.each(["ziyaretci", "alici", "uretici", "toptanci", "yonetici"])(
    "%s, başkasının hiçbir kaydını silemez, sahipliğini ya da zamanını değiştiremez",
    async (kim) => {
      for (const tablo of tablolar) {
        const istemci = kisiler.get(kim)!;
        const id = kayit.get(tablo)!;
        const sil = await istemci.from(tablo as Tablo).delete().eq("id", id).select("id");
        expect(sil.error ? sil.error.code : sil.data, `${kim} siler: ${tablo}`).toEqual(sil.error ? "42501" : []);
        const degistir = await istemci
          .from(tablo as Tablo)
          .update({ olusturulma: "2020-01-01T00:00:00Z" })
          .eq("id", id)
          .select("id");
        expect(degistir.error?.code, `${kim} değiştirir: ${tablo}`).toBe("42501");
        const { count } = await admin.from(tablo as Tablo).select("id", { count: "exact", head: true }).eq("id", id);
        expect(count, `${tablo} duruyor`).toBe(1);
      }
    },
  );
});
