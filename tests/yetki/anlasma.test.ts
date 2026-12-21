import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { kisitIletisi } from "@/lib/etiketler";
import {
  anlasmaKur,
  hesapAc,
  hesaplariSil,
  rolVer,
  sunucu,
  ziyaretci,
  type AnlasmaKurulumu,
  type Hesap,
} from "./yardimci";

const admin = sunucu();

describe("anlaşma, kapora, puan, itiraz ve iletişim yetkisi", () => {
  let k: AnlasmaKurulumu;
  let yonetici: Hesap;
  let sohbetId: string;

  beforeAll(async () => {
    k = await anlasmaKur();
    yonetici = await hesapAc("alici");
    await rolVer(yonetici.id, "yonetici");
    const { data } = await admin
      .from("sohbetler")
      .insert({ anlasma_id: k.anlasmaId, alici_id: k.alici.id, saglayici_id: k.saglayici.id })
      .select("id")
      .single();
    sohbetId = data!.id;
  });

  afterAll(hesaplariSil);

  describe("anlaşma okuma ve yazma", () => {
    it("yalnızca taraflar ve yönetici görür", async () => {
      for (const hesap of [k.alici, k.saglayici, yonetici]) {
        const { data } = await hesap.istemci.from("anlasmalar").select("id").eq("id", k.anlasmaId);
        expect(data).toHaveLength(1);
      }
      const disari = await k.disari.istemci.from("anlasmalar").select("id").eq("id", k.anlasmaId);
      expect(disari.data).toEqual([]);
      const anonim = await ziyaretci().from("anlasmalar").select("id").eq("id", k.anlasmaId);
      expect(anonim.error?.code).toBe("42501");
    });

    it("kullanıcı anlaşma açamaz, durumunu değiştiremez", async () => {
      const ekle = await k.alici.istemci.from("anlasmalar").insert({
        teklif_id: k.teklifId,
        gonderi_id: k.gonderiId,
        alici_id: k.alici.id,
        saglayici_id: k.saglayici.id,
        adet: 1,
        birim_fiyat_kurus: 1,
        kapora_orani: 10,
      });
      expect(ekle.error?.code).toBe("42501");
      for (const hesap of [k.alici, k.saglayici]) {
        const { error } = await hesap.istemci
          .from("anlasmalar")
          .update({ durum: "tamamlandi" })
          .eq("id", k.anlasmaId);
        expect(error?.code).toBe("42501");
      }
    });

    it("kapora oranı yalnızca 10, 30 ya da 50 olabilir", async () => {
      const { error } = await admin.from("anlasmalar").update({ kapora_orani: 20 }).eq("id", k.anlasmaId);
      expect(error?.code).toBe("23514");
      expect(kisitIletisi(error!.message)).toBe("Kapora oranı yüzde 10, 30 ya da 50 olmalıdır.");
    });
  });

  describe("anlaşma olayları değişmezdir", () => {
    it("olayı taraflar okur, ilgisiz kişi okuyamaz", async () => {
      const ekle = await admin
        .from("anlasma_olaylari")
        .insert({ anlasma_id: k.anlasmaId, yeni_durum: "anlasildi" })
        .select("id")
        .single();
      expect(ekle.error).toBeNull();
      const taraf = await k.saglayici.istemci.from("anlasma_olaylari").select("id").eq("id", ekle.data!.id);
      expect(taraf.data).toHaveLength(1);
      const disari = await k.disari.istemci.from("anlasma_olaylari").select("id").eq("id", ekle.data!.id);
      expect(disari.data).toEqual([]);
    });

    it("kullanıcı olay yazamaz; service_role dahil kimse güncelleyemez ya da silemez", async () => {
      const yaz = await k.alici.istemci
        .from("anlasma_olaylari")
        .insert({ anlasma_id: k.anlasmaId, yeni_durum: "tamamlandi" });
      expect(yaz.error?.code).toBe("42501");

      const { data } = await admin.from("anlasma_olaylari").select("id").eq("anlasma_id", k.anlasmaId).limit(1).single();
      const guncelle = await admin.from("anlasma_olaylari").update({ aciklama: "değişti" }).eq("id", data!.id);
      expect(guncelle.error?.code).toBe("42501");
      const sil = await admin.from("anlasma_olaylari").delete().eq("id", data!.id);
      expect(sil.error?.code).toBe("42501");
    });
  });

  describe("kapora kaydı", () => {
    const kayit = (anlasmaId: string, gonderen: string) => ({
      anlasma_id: anlasmaId,
      gonderen_id: gonderen,
      tutar_kurus: 1875000,
    });

    it("alıcı kendi anlaşmasına kayıt girer; taraflar okur, ilgisiz kişi okuyamaz", async () => {
      const { data, error } = await k.alici.istemci
        .from("kapora_kayitlari")
        .insert(kayit(k.anlasmaId, k.alici.id))
        .select("id")
        .single();
      expect(error).toBeNull();
      const saglayici = await k.saglayici.istemci.from("kapora_kayitlari").select("id").eq("id", data!.id);
      expect(saglayici.data).toHaveLength(1);
      const disari = await k.disari.istemci.from("kapora_kayitlari").select("id").eq("id", data!.id);
      expect(disari.data).toEqual([]);
    });

    it("sağlayıcı ve ilgisiz kişi kayıt giremez; başkası adına da girilemez", async () => {
      const saglayici = await k.saglayici.istemci
        .from("kapora_kayitlari")
        .insert(kayit(k.anlasmaId, k.saglayici.id));
      expect(saglayici.error?.code).toBe("42501");
      const disari = await k.disari.istemci.from("kapora_kayitlari").insert(kayit(k.anlasmaId, k.disari.id));
      expect(disari.error?.code).toBe("42501");
      const adina = await k.alici.istemci.from("kapora_kayitlari").insert(kayit(k.anlasmaId, k.saglayici.id));
      expect(adina.error?.code).toBe("42501");
    });

    it("alıcı kendi kaydını onaylayamaz ve güncelleyemez", async () => {
      const onayli = await k.alici.istemci
        .from("kapora_kayitlari")
        .insert({ ...kayit(k.anlasmaId, k.alici.id), onaylandi: true } as never);
      expect(onayli.error?.code).toBe("42501");
      const guncelle = await k.alici.istemci
        .from("kapora_kayitlari")
        .update({ onaylandi: true } as never)
        .eq("anlasma_id", k.anlasmaId);
      expect(guncelle.error?.code).toBe("42501");
    });

    it("tutar sıfır olamaz", async () => {
      const { error } = await k.alici.istemci
        .from("kapora_kayitlari")
        .insert({ ...kayit(k.anlasmaId, k.alici.id), tutar_kurus: 0 });
      expect(error?.code).toBe("23514");
      expect(kisitIletisi(error!.message)).toBe("Kapora tutarı sıfırdan büyük olmalıdır.");
    });
  });

  describe("puan", () => {
    it("tamamlanmamış anlaşmada puan verilemez", async () => {
      const { error } = await k.alici.istemci
        .from("puanlar")
        .insert({ anlasma_id: k.anlasmaId, puanlayan_id: k.alici.id, puanlanan_id: k.saglayici.id, puan: 5 });
      expect(error?.code).toBe("42501");
    });

    it("tamamlanınca taraflar karşılıklı puan verir; firma ortalaması güncellenir", async () => {
      await admin.from("anlasmalar").update({ durum: "tamamlandi" }).eq("id", k.anlasmaId);
      const { data: firma } = await admin.from("firmalar").select("id").eq("sahip_id", k.saglayici.id).single();

      const iyi = await k.alici.istemci
        .from("puanlar")
        .insert({ anlasma_id: k.anlasmaId, puanlayan_id: k.alici.id, puanlanan_id: k.saglayici.id, puan: 4, yorum: "Zamanında teslim." });
      expect(iyi.error).toBeNull();
      const karsi = await k.saglayici.istemci
        .from("puanlar")
        .insert({ anlasma_id: k.anlasmaId, puanlayan_id: k.saglayici.id, puanlanan_id: k.alici.id, puan: 5 });
      expect(karsi.error).toBeNull();

      const guncel = await admin.from("firmalar").select("puan_ortalamasi, puan_sayisi").eq("id", firma!.id).single();
      expect(guncel.data?.puan_sayisi).toBe(1);
      expect(Number(guncel.data?.puan_ortalamasi)).toBe(4);
    });

    it("aynı anlaşmaya ikinci puan, kendine puan ve ilgisiz kişinin puanı reddedilir", async () => {
      const ikinci = await k.alici.istemci
        .from("puanlar")
        .insert({ anlasma_id: k.anlasmaId, puanlayan_id: k.alici.id, puanlanan_id: k.saglayici.id, puan: 1 });
      expect(ikinci.error?.code).toBe("23505");
      expect(kisitIletisi(ikinci.error!.message)).toBe("Bu anlaşma için zaten puan verdiniz.");

      const kendine = await k.alici.istemci
        .from("puanlar")
        .insert({ anlasma_id: k.anlasmaId, puanlayan_id: k.alici.id, puanlanan_id: k.alici.id, puan: 5 });
      expect(kendine.error).not.toBeNull();

      const disari = await k.disari.istemci
        .from("puanlar")
        .insert({ anlasma_id: k.anlasmaId, puanlayan_id: k.disari.id, puanlanan_id: k.saglayici.id, puan: 1 });
      expect(disari.error?.code).toBe("42501");
    });

    it("puan 1-5 dışına çıkamaz; puanı kimse güncelleyemez", async () => {
      const aralik = await admin
        .from("puanlar")
        .update({ puan: 6 })
        .eq("anlasma_id", k.anlasmaId);
      expect(aralik.error?.code).toBe("23514");
      const guncelle = await k.alici.istemci.from("puanlar").update({ puan: 1 } as never).eq("anlasma_id", k.anlasmaId);
      expect(guncelle.error?.code).toBe("42501");
    });
  });

  describe("itiraz", () => {
    let itirazId: string;

    it("yalnızca anlaşmanın tarafı itiraz açar", async () => {
      const gerekce = "Teslim edilen ürünler numuneyle uyuşmuyor.";
      const iyi = await k.alici.istemci
        .from("itirazlar")
        .insert({ anlasma_id: k.anlasmaId, acan_id: k.alici.id, gerekce })
        .select("id")
        .single();
      expect(iyi.error).toBeNull();
      itirazId = iyi.data!.id;

      const disari = await k.disari.istemci
        .from("itirazlar")
        .insert({ anlasma_id: k.anlasmaId, acan_id: k.disari.id, gerekce });
      expect(disari.error?.code).toBe("42501");
      const okuma = await k.disari.istemci.from("itirazlar").select("id").eq("id", itirazId);
      expect(okuma.data).toEqual([]);
    });

    it("açan taraf kendi itirazına yanıt yazamaz; karşı taraf yanıtlar", async () => {
      const acan = await k.alici.istemci
        .from("itirazlar")
        .update({ yanit: "Kendi kendime yanıt" })
        .eq("id", itirazId)
        .select();
      expect(acan.data).toEqual([]);

      const karsi = await k.saglayici.istemci
        .from("itirazlar")
        .update({ yanit: "Ürünler onaylı numuneyle birebirdir." })
        .eq("id", itirazId)
        .select("durum");
      expect(karsi.data).toEqual([{ durum: "yanitlandi" }]);
    });

    it("taraflar karar yazamaz; yönetici gerekçeli karar verir", async () => {
      const taraf = await k.saglayici.istemci.from("itirazlar").update({ karar: "Haklıyım" }).eq("id", itirazId);
      expect(taraf.error?.code).toBe("42501");
      const durum = await k.saglayici.istemci
        .from("itirazlar")
        .update({ durum: "karara_baglandi" } as never)
        .eq("id", itirazId);
      expect(durum.error?.code).toBe("42501");

      const yoneticiKarar = await yonetici.istemci
        .from("itirazlar")
        .update({ karar: "Ürünler kontrol edildi; itiraz yersizdir." })
        .eq("id", itirazId)
        .select("durum, karar_veren_id");
      expect(yoneticiKarar.data).toEqual([{ durum: "karara_baglandi", karar_veren_id: yonetici.id }]);
    });
  });

  describe("sohbet ve mesaj", () => {
    it("sohbeti yalnızca taraflar görür; kullanıcı sohbet açamaz", async () => {
      const taraf = await k.alici.istemci.from("sohbetler").select("id").eq("id", sohbetId);
      expect(taraf.data).toHaveLength(1);
      const disari = await k.disari.istemci.from("sohbetler").select("id").eq("id", sohbetId);
      expect(disari.data).toEqual([]);
      const ac = await k.alici.istemci
        .from("sohbetler")
        .insert({ teklif_id: k.teklifId, alici_id: k.alici.id, saglayici_id: k.saglayici.id });
      expect(ac.error?.code).toBe("42501");
    });

    it("taraf kendi adına yazar; ilgisiz kişi ve başkası adına yazım reddedilir", async () => {
      const iyi = await k.alici.istemci
        .from("mesajlar")
        .insert({ sohbet_id: sohbetId, gonderen_id: k.alici.id, icerik: "Merhaba, numune ne zaman çıkar?" })
        .select("id")
        .single();
      expect(iyi.error).toBeNull();

      const disari = await k.disari.istemci
        .from("mesajlar")
        .insert({ sohbet_id: sohbetId, gonderen_id: k.disari.id, icerik: "Araya girdim" });
      expect(disari.error?.code).toBe("42501");
      const adina = await k.alici.istemci
        .from("mesajlar")
        .insert({ sohbet_id: sohbetId, gonderen_id: k.saglayici.id, icerik: "Sahte mesaj" });
      expect(adina.error?.code).toBe("42501");

      const karsi = await k.saglayici.istemci.from("mesajlar").select("id").eq("id", iyi.data!.id);
      expect(karsi.data).toHaveLength(1);
      const okumaDisari = await k.disari.istemci.from("mesajlar").select("id").eq("id", iyi.data!.id);
      expect(okumaDisari.data).toEqual([]);
    });

    it("içerik değiştirilemez; okundu işaretini yalnızca alan taraf koyar", async () => {
      const { data } = await k.alici.istemci.from("mesajlar").select("id").eq("sohbet_id", sohbetId).limit(1).single();
      const icerik = await k.alici.istemci
        .from("mesajlar")
        .update({ icerik: "Değiştirildi" } as never)
        .eq("id", data!.id);
      expect(icerik.error?.code).toBe("42501");

      const gonderen = await k.alici.istemci.from("mesajlar").update({ okundu: true }).eq("id", data!.id).select();
      expect(gonderen.data).toEqual([]);
      const alan = await k.saglayici.istemci.from("mesajlar").update({ okundu: true }).eq("id", data!.id).select();
      expect(alan.data).toHaveLength(1);
    });

    it("boş ve çok uzun mesaj reddedilir", async () => {
      for (const icerik of ["", "a".repeat(2001)]) {
        const { error } = await k.alici.istemci
          .from("mesajlar")
          .insert({ sohbet_id: sohbetId, gonderen_id: k.alici.id, icerik });
        expect(error?.code).toBe("23514");
      }
    });
  });

  describe("bildirim", () => {
    it("yalnızca sahibi okur ve okundu işaretler; kullanıcı bildirim yazamaz", async () => {
      const { data } = await admin
        .from("bildirimler")
        .insert({ kullanici_id: k.alici.id, tur: "teklif", baslik: "Yeni teklif geldi", baglanti: "/tekliflerim" })
        .select("id")
        .single();
      const sahip = await k.alici.istemci.from("bildirimler").select("id").eq("id", data!.id);
      expect(sahip.data).toHaveLength(1);
      const baskasi = await k.saglayici.istemci.from("bildirimler").select("id").eq("id", data!.id);
      expect(baskasi.data).toEqual([]);

      const okundu = await k.alici.istemci.from("bildirimler").update({ okundu: true }).eq("id", data!.id).select();
      expect(okundu.data).toHaveLength(1);
      const baslik = await k.alici.istemci
        .from("bildirimler")
        .update({ baslik: "Sahte" } as never)
        .eq("id", data!.id);
      expect(baslik.error?.code).toBe("42501");

      const yaz = await k.alici.istemci
        .from("bildirimler")
        .insert({ kullanici_id: k.alici.id, tur: "x", baslik: "Kendime bildirim" });
      expect(yaz.error?.code).toBe("42501");
    });

    it("site dışı bağlantı reddedilir", async () => {
      for (const baglanti of ["https://kotu.example", "//kotu.example", "javascript:alert(1)"]) {
        const { error } = await admin
          .from("bildirimler")
          .insert({ kullanici_id: k.alici.id, tur: "x", baslik: "Dış bağlantı", baglanti });
        expect(error?.code, baglanti).toBe("23514");
      }
    });
  });
});
