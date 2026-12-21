import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hesapAc, hesaplariSil, sunucu, ziyaretci, type Hesap } from "./yardimci";

const admin = sunucu();
const hakAl = (kullaniciId: string, kota = 100, islem = "talep") =>
  admin.rpc("ai_hakki_al", { p_kullanici_id: kullaniciId, p_islem: islem, p_model: "test", p_kota: kota });
const kullanilan = async (hesap: Hesap, id = hesap.id) =>
  (await hesap.istemci.rpc("ai_kullanilan_hak", { p_kullanici_id: id })).data;

let alici: Hesap;
let diger: Hesap;

beforeAll(async () => {
  [alici, diger] = await Promise.all([hesapAc("alici"), hesapAc("alici")]);
});
afterAll(hesaplariSil);

describe("ai_kullanimi", () => {
  it("kullanıcı yalnızca kendi kaydını okur, hiçbir şey yazamaz", async () => {
    const { data: id } = await hakAl(alici.id);
    expect((await alici.istemci.from("ai_kullanimi").select("id")).data).toEqual([{ id }]);
    expect((await diger.istemci.from("ai_kullanimi").select("id")).data).toEqual([]);
    expect(await kullanilan(diger, alici.id)).toBe(0);

    const tablo = alici.istemci.from("ai_kullanimi");
    const yazmalar = await Promise.all([
      tablo.insert({ kullanici_id: alici.id, islem: "talep", model: "x" }),
      tablo.update({ durum: "hata" }).eq("id", id!),
      tablo.delete().eq("id", id!),
    ]);
    for (const { error } of yazmalar) expect(error?.code).toBe("42501");
  });

  it("ziyaretçi okuyamaz; hak alma işlevi istemciye kapalıdır", async () => {
    expect((await ziyaretci().from("ai_kullanimi").select("id")).error?.code).toBe("42501");
    expect((await ziyaretci().rpc("ai_kullanilan_hak", { p_kullanici_id: alici.id })).error?.code).toBe("42501");
    for (const istemci of [ziyaretci(), alici.istemci]) {
      const { error } = await istemci.rpc("ai_hakki_al", {
        p_kullanici_id: alici.id, p_islem: "talep", p_model: "x", p_kota: 1000,
      });
      expect(error?.code).toBe("42501");
    }
  });

  it("eşzamanlı istekler kotayı aşamaz", async () => {
    const sonuclar = await Promise.all(Array.from({ length: 10 }, () => hakAl(diger.id, 3)));
    expect(sonuclar.every(({ error }) => error === null)).toBe(true);
    expect(sonuclar.filter(({ data }) => data !== null)).toHaveLength(3);
    expect(await kullanilan(diger)).toBe(3);
  });

  it("token harcamayan hata ve dünkü kayıt sayılmaz; harcayan hata sayılır", async () => {
    const hesap = await hesapAc("alici");
    const [bos, harcayan, dunku] = await Promise.all([hakAl(hesap.id), hakAl(hesap.id), hakAl(hesap.id, 100, "parca")]);
    const yaz = (id: string | null, degerler: object) => admin.from("ai_kullanimi").update(degerler).eq("id", id!);
    await yaz(bos.data, { durum: "hata" });
    await yaz(harcayan.data, { durum: "hata", girdi_token: 10 });
    await yaz(dunku.data, { durum: "tamam", olusturulma: new Date(Date.now() - 24 * 3600_000).toISOString() });
    expect(await kullanilan(hesap)).toBe(1);
  });

  it("geçersiz işlem ve olmayan kullanıcı reddedilir", async () => {
    expect((await hakAl(alici.id, 100, "sil")).error?.code).toBe("23514");
    expect((await hakAl(randomUUID())).error?.code).toBe("23503");
  });
});
