import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { kisitIletisi } from "@/lib/etiketler";
import {
  DEMO,
  firmaAc,
  girisYap,
  hesapAc,
  hesaplariSil,
  rolVer,
  sunucu,
  type Hesap,
} from "./yardimci";

const admin = sunucu();

describe("kimlik, rol ve doğrulama yetkisi", () => {
  let uretici: Hesap;
  let diger: Hesap;
  let alici: Hesap;
  let yonetici: Hesap;
  let ureticiFirma: string;
  let digerFirma: string;

  beforeAll(async () => {
    uretici = await hesapAc("uretici");
    diger = await hesapAc("uretici");
    alici = await hesapAc("alici");
    yonetici = await hesapAc("alici");
    await rolVer(yonetici.id, "yonetici");
    ureticiFirma = await firmaAc(uretici.id);
    digerFirma = await firmaAc(diger.id);
  });

  afterAll(hesaplariSil);

  it("kayıtta seçilen rol verilir; yonetici rolü asla verilmez", async () => {
    const sahte = await hesapAc("yonetici" as never);
    const { data } = await admin.from("kullanici_rolleri").select("rol").eq("kullanici_id", sahte.id);
    expect(data).toEqual([]);

    const normal = await admin.from("kullanici_rolleri").select("rol").eq("kullanici_id", uretici.id);
    expect(normal.data).toEqual([{ rol: "uretici" }]);
  });

  describe("kullanıcı kendi rolünü değiştiremez", () => {
    it("kendine yonetici rolü ekleyemez", async () => {
      const { error } = await uretici.istemci
        .from("kullanici_rolleri")
        .insert({ kullanici_id: uretici.id, rol: "yonetici" });
      expect(error?.code).toBe("42501");
    });

    it("başkasına rol ekleyemez", async () => {
      const { error } = await uretici.istemci
        .from("kullanici_rolleri")
        .insert({ kullanici_id: alici.id, rol: "uretici" });
      expect(error?.code).toBe("42501");
    });

    it("var olan rolünü yonetici yapacak şekilde güncelleyemez", async () => {
      const { error } = await uretici.istemci
        .from("kullanici_rolleri")
        .update({ rol: "yonetici" })
        .eq("kullanici_id", uretici.id);
      expect(error?.code).toBe("42501");
      const { data } = await admin.from("kullanici_rolleri").select("rol").eq("kullanici_id", uretici.id);
      expect(data).toEqual([{ rol: "uretici" }]);
    });

    it("yonetici rolünü kaldıramaz ve yönetici rolü olmayan rolleri kendisi ekleyip kaldırabilir", async () => {
      const ekle = await alici.istemci
        .from("kullanici_rolleri")
        .insert({ kullanici_id: alici.id, rol: "toptanci" });
      expect(ekle.error).toBeNull();
      const kaldir = await alici.istemci
        .from("kullanici_rolleri")
        .delete()
        .eq("kullanici_id", alici.id)
        .eq("rol", "toptanci")
        .select();
      expect(kaldir.data).toHaveLength(1);

      const yoneticiKaldir = await yonetici.istemci
        .from("kullanici_rolleri")
        .delete()
        .eq("kullanici_id", yonetici.id)
        .eq("rol", "alici")
        .select();
      expect(yoneticiKaldir.error).toBeNull();
    });

    it("başkasının rolünü silemez", async () => {
      const { data } = await uretici.istemci
        .from("kullanici_rolleri")
        .delete()
        .eq("kullanici_id", diger.id)
        .select();
      expect(data).toEqual([]);
      const kalan = await admin.from("kullanici_rolleri").select("rol").eq("kullanici_id", diger.id);
      expect(kalan.data).toHaveLength(1);
    });

    it("rol değişiklikleri işlem kaydına düşer", async () => {
      const { data } = await admin
        .from("islem_kaydi")
        .select("eylem")
        .eq("hedef_id", alici.id)
        .in("eylem", ["rol_eklendi", "rol_kaldirildi"]);
      expect(data!.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe("kullanıcı kendine doğrulanmış rozeti veremez", () => {
    it("firmalar.dogrulandi sütununu güncelleyemez", async () => {
      const { error } = await uretici.istemci
        .from("firmalar")
        .update({ dogrulandi: true })
        .eq("id", ureticiFirma);
      expect(error?.code).toBe("42501");
      const { data } = await admin.from("firmalar").select("dogrulandi").eq("id", ureticiFirma).single();
      expect(data?.dogrulandi).toBe(false);
    });

    it("rozetli firma açamaz", async () => {
      const yeni = await hesapAc("toptanci");
      const { error } = await yeni.istemci.from("firmalar").insert({
        sahip_id: yeni.id,
        ad: "Sahte Rozet A.Ş.",
        sehir: "Bursa",
        dogrulandi: true,
      } as never);
      expect(error?.code).toBe("42501");
    });

    it("puan ve sahip sütunlarını güncelleyemez", async () => {
      for (const alan of [
        { puan_ortalamasi: 5 },
        { puan_sayisi: 99 },
        { tamamlanan_is_sayisi: 99 },
        { sahip_id: alici.id },
        { dogrulanma: new Date().toISOString() },
      ]) {
        const { error } = await uretici.istemci.from("firmalar").update(alan as never).eq("id", ureticiFirma);
        expect(error?.code, JSON.stringify(alan)).toBe("42501");
      }
    });

    it("başkasının firmasını düzenleyemez", async () => {
      const { data } = await uretici.istemci
        .from("firmalar")
        .update({ ad: "Ele geçirildi" })
        .eq("id", digerFirma)
        .select();
      expect(data).toEqual([]);
    });

    it("kendi firmasını düzenler; geçersiz kapora oranı Türkçe iletiye çevrilir", async () => {
      const iyi = await uretici.istemci
        .from("firmalar")
        .update({ aciklama: "Yeni açıklama", kapora_orani: 50 })
        .eq("id", ureticiFirma)
        .select();
      expect(iyi.data).toHaveLength(1);

      const kotu = await uretici.istemci
        .from("firmalar")
        .update({ kapora_orani: 20 })
        .eq("id", ureticiFirma);
      expect(kotu.error?.code).toBe("23514");
      expect(kisitIletisi(kotu.error!.message)).toBe("Kapora oranı yüzde 10, 30 ya da 50 olmalıdır.");
    });

    it("başvuruyu kendisi onaylayamaz", async () => {
      const { error: basvuruHata } = await uretici.istemci.from("dogrulama_basvurulari").insert({
        firma_id: ureticiFirma,
        basvuran_id: uretici.id,
        vergi_no: "1234567890",
        vergi_dairesi: "Bursa Vergi Dairesi",
        levha_yolu: `${uretici.id}/levha.pdf`,
      });
      expect(basvuruHata).toBeNull();

      const onay = await uretici.istemci
        .from("dogrulama_basvurulari")
        .update({ durum: "onaylandi" })
        .eq("firma_id", ureticiFirma)
        .select();
      expect(onay.data).toEqual([]);

      const { data } = await admin.from("firmalar").select("dogrulandi").eq("id", ureticiFirma).single();
      expect(data?.dogrulandi).toBe(false);
    });

    it("yalnızca alıcı rolündeki hesap başvuru yapamaz; ikinci bekleyen başvuru reddedilir", async () => {
      const salt = await hesapAc("alici");
      const saltFirma = await firmaAc(salt.id);
      const red = await salt.istemci.from("dogrulama_basvurulari").insert({
        firma_id: saltFirma,
        basvuran_id: salt.id,
        vergi_no: "1234567890",
        vergi_dairesi: "Bursa Vergi Dairesi",
        levha_yolu: `${salt.id}/levha.pdf`,
      });
      expect(red.error?.code).toBe("42501");

      const baskasinin = await uretici.istemci.from("dogrulama_basvurulari").insert({
        firma_id: digerFirma,
        basvuran_id: uretici.id,
        vergi_no: "1234567890",
        vergi_dairesi: "Bursa Vergi Dairesi",
        levha_yolu: `${uretici.id}/levha3.pdf`,
      });
      expect(baskasinin.error?.code).toBe("42501");

      const cift = await uretici.istemci.from("dogrulama_basvurulari").insert({
        firma_id: ureticiFirma,
        basvuran_id: uretici.id,
        vergi_no: "1234567890",
        vergi_dairesi: "Bursa Vergi Dairesi",
        levha_yolu: `${uretici.id}/levha2.pdf`,
      });
      expect(cift.error?.code).toBe("23505");
      expect(kisitIletisi(cift.error!.message)).toContain("zaten inceleniyor");
    });
  });

  describe("yönetici kararı", () => {
    it("başvuruyu onaylayınca firma doğrulanır ve işlem kaydı düşer", async () => {
      const { data } = await yonetici.istemci
        .from("dogrulama_basvurulari")
        .update({ durum: "onaylandi" })
        .eq("firma_id", ureticiFirma)
        .select("id, inceleyen_id, karar_zamani");
      expect(data).toHaveLength(1);
      expect(data![0].inceleyen_id).toBe(yonetici.id);
      expect(data![0].karar_zamani).not.toBeNull();

      const firma = await admin.from("firmalar").select("dogrulandi").eq("id", ureticiFirma).single();
      expect(firma.data?.dogrulandi).toBe(true);

      const kayit = await yonetici.istemci
        .from("islem_kaydi")
        .select("eylem")
        .eq("hedef_id", data![0].id);
      expect(kayit.data).toEqual([{ eylem: "basvuru_onaylandi" }]);
    });

    it("karara bağlanmış başvuru yeniden değerlendirilemez", async () => {
      const { error } = await yonetici.istemci
        .from("dogrulama_basvurulari")
        .update({ durum: "reddedildi", ret_gerekcesi: "Vazgeçildi" })
        .eq("firma_id", ureticiFirma);
      expect(error?.code).toBe("42501");
    });

    it("gerekçesiz ret kabul edilmez", async () => {
      await diger.istemci.from("dogrulama_basvurulari").insert({
        firma_id: digerFirma,
        basvuran_id: diger.id,
        vergi_no: "9876543210",
        vergi_dairesi: "İzmir Vergi Dairesi",
        levha_yolu: `${diger.id}/levha.pdf`,
      });
      const { error } = await yonetici.istemci
        .from("dogrulama_basvurulari")
        .update({ durum: "reddedildi" })
        .eq("firma_id", digerFirma);
      expect(error?.code).toBe("23514");
      expect(kisitIletisi(error!.message)).toBe("Ret için gerekçe yazmalısınız.");

      const gerekceli = await yonetici.istemci
        .from("dogrulama_basvurulari")
        .update({ durum: "reddedildi", ret_gerekcesi: "Vergi levhası okunaklı değil." })
        .eq("firma_id", digerFirma)
        .select();
      expect(gerekceli.data).toHaveLength(1);
      const firma = await admin.from("firmalar").select("dogrulandi").eq("id", digerFirma).single();
      expect(firma.data?.dogrulandi).toBe(false);
    });
  });

  describe("profil ve işlem kaydı okuma", () => {
    it("kullanıcı yalnızca kendi profilini görür ve düzenler", async () => {
      const liste = await uretici.istemci.from("profiller").select("id");
      expect(liste.data).toEqual([{ id: uretici.id }]);

      const iyi = await uretici.istemci
        .from("profiller")
        .update({ telefon: "+90 532 111 22 33" })
        .eq("id", uretici.id)
        .select();
      expect(iyi.data).toHaveLength(1);

      const baskasi = await uretici.istemci
        .from("profiller")
        .update({ ad_soyad: "Ele geçirildi" })
        .eq("id", diger.id)
        .select();
      expect(baskasi.data).toEqual([]);

      const kimlik = await uretici.istemci
        .from("profiller")
        .update({ id: alici.id } as never)
        .eq("id", uretici.id);
      expect(kimlik.error?.code).toBe("42501");
    });

    it("geçersiz telefon Türkçe iletiye çevrilir", async () => {
      const { error } = await uretici.istemci
        .from("profiller")
        .update({ telefon: "abc" })
        .eq("id", uretici.id);
      expect(error?.code).toBe("23514");
      expect(kisitIletisi(error!.message)).toBe("Telefon numarası geçerli biçimde değil.");
    });

    it("yönetici bütün profilleri ve işlem kaydını görür; diğerleri göremez", async () => {
      const demoYonetici = await girisYap(DEMO.yonetici);
      const profiller = await demoYonetici.from("profiller").select("id", { count: "exact", head: true });
      expect(profiller.count).toBeGreaterThan(80);
      const kayit = await demoYonetici.from("islem_kaydi").select("id").limit(1);
      expect(kayit.data!.length).toBe(1);

      const digerKayit = await uretici.istemci.from("islem_kaydi").select("id").limit(1);
      expect(digerKayit.data).toEqual([]);
    });

    it("değişmez kayıt güncellenemez ve silinemez (service_role dahil)", async () => {
      const { data } = await admin.from("islem_kaydi").select("id").limit(1).single();
      const guncelle = await admin.from("islem_kaydi").update({ eylem: "degisti" }).eq("id", data!.id);
      expect(guncelle.error?.code).toBe("42501");
      const sil = await admin.from("islem_kaydi").delete().eq("id", data!.id);
      expect(sil.error?.code).toBe("42501");
    });
  });
});
