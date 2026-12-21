import { describe, expect, it } from "vitest";
import { ANLASMA_DURUMU_ETIKETI } from "@/lib/etiketler";
import { bildirimAyrintisi, bildirimMetni, sayacYaz } from "./metin";

describe("bildirim metni", () => {
  it("her anlaşma durumunun metni vardır", () => {
    for (const durum of Object.keys(ANLASMA_DURUMU_ETIKETI)) {
      expect(bildirimMetni(durum), durum).not.toBe("Bildirim");
    }
    expect(bildirimMetni("kapora_gonderildi")).toBe("Sipariş: Kapora gönderildi");
    expect(bildirimMetni("teklif_kabul")).toBe("Teklifiniz kabul edildi");
  });

  it("bilinmeyen tür ekranı bozmaz", () => {
    expect(bildirimMetni("toString")).toBe("Bildirim");
  });

  it("ayrıntının ne olduğunu yazar", () => {
    expect(bildirimAyrintisi("yeni_mesaj", "Usta A.Ş.")).toBe("Gönderen: Usta A.Ş.");
    expect(bildirimAyrintisi("teklif_ret", "Fiyat yüksek")).toBe("Ret nedeni: Fiyat yüksek");
    expect(bildirimAyrintisi("iptal", null)).toBeNull();
    expect(bildirimAyrintisi("itirazda", "Eksik geldi")).toBe("Açıklama: Eksik geldi");
    expect(bildirimAyrintisi("itiraz_yaniti", "Tam gitti")).toBe("Yanıt: Tam gitti");
    expect(bildirimAyrintisi("itiraz_surdur", "Kanıt yok")).toBe("Karar gerekçesi: Kanıt yok");
  });

  it("sayaç iki basamağı aşmaz", () => {
    expect([sayacYaz(1), sayacYaz(99), sayacYaz(100)]).toEqual(["1", "99", "99+"]);
  });
});
