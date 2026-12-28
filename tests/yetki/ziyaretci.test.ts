import { describe, expect, it } from "vitest";
import { DEMO, girisYap, sunucu, ziyaretci } from "./yardimci";

const KAPALI_TABLOLAR = [
  "profiller",
  "kullanici_rolleri",
  "dogrulama_basvurulari",
  "teklifler",
  "teklif_istekleri",
  "anlasmalar",
  "anlasma_olaylari",
  "kapora_kayitlari",
  "sohbetler",
  "mesajlar",
  "bildirimler",
  "itirazlar",
  "islem_kaydi",
] as const;

describe("RLS denetimi", () => {
  it("RLS kapalı ya da kuralsız tablo yoktur", async () => {
    const { data, error } = await sunucu().rpc("rls_eksik_tablolar");
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("denetim işlevini oturumsuz ve oturumlu kullanıcı çalıştıramaz", async () => {
    const anonim = await ziyaretci().rpc("rls_eksik_tablolar");
    expect(anonim.error?.code).toBe("42501");
    const alici = await girisYap(DEMO.alici);
    const oturumlu = await alici.rpc("rls_eksik_tablolar");
    expect(oturumlu.error?.code).toBe("42501");
  });
});

describe("oturumsuz ziyaretçi", () => {
  const anonim = ziyaretci();

  it("kategorileri, firmaları ve puanları okuyabilir", async () => {
    for (const tablo of ["kategoriler", "firmalar", "puanlar"] as const) {
      const { data, error } = await anonim.from(tablo).select("id").limit(1);
      expect(error, tablo).toBeNull();
      expect(data, tablo).not.toBeNull();
    }
    const { data } = await anonim.from("kategoriler").select("id");
    expect(data?.length).toBeGreaterThanOrEqual(10);
  });

  it("yalnızca herkese açık, yayındaki ilanları görür", async () => {
    const { data, error } = await anonim
      .from("gonderiler")
      .select("id, gorunurluk, durum")
      .limit(100);
    expect(error).toBeNull();
    expect(data!.length).toBeGreaterThan(0);
    for (const ilan of data!) {
      expect(ilan.gorunurluk).toBe("herkes");
      expect(ilan.durum).toBe("yayinda");
    }
    const gizli = await anonim.from("gonderiler").select("id").eq("gorunurluk", "dogrulanmis");
    expect(gizli.data).toEqual([]);
  });

  it("aktif stok ürünlerini ve fiyat kademelerini görür", async () => {
    const urun = await anonim.from("stok_urunleri").select("id, aktif").limit(20);
    expect(urun.error).toBeNull();
    expect(urun.data!.length).toBeGreaterThan(0);
    expect(urun.data!.every((u) => u.aktif)).toBe(true);
    const kademe = await anonim.from("fiyat_kademeleri").select("id").limit(5);
    expect(kademe.data!.length).toBeGreaterThan(0);
  });

  it.each(KAPALI_TABLOLAR)("%s tablosunu okuyamaz", async (tablo) => {
    const { data, error } = await anonim.from(tablo).select("*").limit(1);
    expect(error?.code).toBe("42501");
    expect(data).toBeNull();
  });

  it("hiçbir tabloya yazamaz", async () => {
    const ilan = await anonim.from("gonderiler").insert({
      sahip_id: "00000000-0000-0000-0000-000000000000",
      tur: "uretim_talebi",
      baslik: "Yetkisiz ilan denemesi",
      adet: 10,
      sehir: "Bursa",
    });
    expect(ilan.error?.code).toBe("42501");

    const kategori = await anonim.from("kategoriler").insert({ ad: "Sahte", slug: "sahte" });
    expect(kategori.error?.code).toBe("42501");

    const firma = await anonim
      .from("firmalar")
      .update({ ad: "Ele geçirildi" })
      .eq("ad", "x");
    expect(firma.error?.code).toBe("42501");
  });

  it("yetki işlevlerini çağıramaz", async () => {
    const yonetici = await anonim.rpc("yonetici_mi");
    expect(yonetici.error?.code).toBe("42501");
    const rol = await anonim.rpc("rol_var_mi", { p_rol: "yonetici" });
    expect(rol.error?.code).toBe("42501");
  });

  it("tetikleyici işlevlerini çağıramaz", async () => {
    const rpc = anonim.rpc as unknown as (ad: string) => PromiseLike<{ error: { code?: string } | null }>;
    for (const ad of ["yeni_kullanici_hazirla", "basvuru_kararini_uygula", "degistirilemez"]) {
      const { error } = await rpc.call(anonim, ad);
      expect(error, ad).not.toBeNull();
    }
  });
});
