import { describe, expect, it } from "vitest";
import {
  ANLASMA_DURUMU_ETIKETI,
  KAPORA_ORANLARI,
  kisitIletisi,
  ROL_ETIKETI,
} from "@/lib/etiketler";

describe("etiketler", () => {
  it("rol ve anlaşma durumları Türkçe etiket taşır", () => {
    expect(ROL_ETIKETI.toptanci).toBe("Toptancı");
    expect(ANLASMA_DURUMU_ETIKETI.kapora_gonderildi).toBe("Kapora gönderildi");
  });

  it("kapora oranları sözleşmedeki gibidir", () => {
    expect([...KAPORA_ORANLARI]).toEqual([10, 30, 50]);
  });

  it("kısıt adını Türkçe iletiye çevirir", () => {
    const hata =
      'new row for relation "gonderiler" violates check constraint "gonderiler_adet_pozitif"';
    expect(kisitIletisi(hata)).toBe("Adet sıfırdan büyük olmalıdır.");
  });

  it("bilinmeyen ya da kısıtsız hatada null döner", () => {
    expect(kisitIletisi("bağlantı kesildi")).toBeNull();
    expect(kisitIletisi('violates check constraint "bilinmeyen_kisit"')).toBeNull();
  });
});
