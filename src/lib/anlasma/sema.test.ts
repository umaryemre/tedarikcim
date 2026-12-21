import { describe, expect, it } from "vitest";
import { gunYaz } from "@/lib/bicim";
import { alanHatalari } from "@/lib/form/sonuc";
import { gunEkle } from "@/lib/teklif/kurallar";
import { gecisSemasi, kaporaSemasi } from "./sema";

const kimlik = {
  anlasma_id: "3f0c2a4e-0000-4000-8000-000000000001",
  surum: "2026-12-21T10:00:00.123456+00:00",
};
const bugun = gunYaz(new Date());

describe("gecisSemasi", () => {
  const hata = (ek: Record<string, unknown>) => {
    const sonuc = gecisSemasi.safeParse({ ...kimlik, ...ek });
    return sonuc.success ? null : alanHatalari(sonuc.error);
  };

  it("gerekçe isteyen eylemde kısa açıklamayı reddeder, diğerinde boş geçer", () => {
    for (const eylem of ["iptal", "kapora_ulasmadi", "numune_duzelt"]) {
      expect(hata({ eylem, aciklama: "  kısa  " })?.aciklama, eylem).toMatch(/En az 10 karakter/);
      expect(hata({ eylem, aciklama: "Yeterince uzun bir gerekçe." }), eylem).toBeNull();
    }
    expect(hata({ eylem: "kapora_onayla" })).toBeNull();
  });

  it("uzun açıklamayı, bilinmeyen eylemi, kapora gönderimini ve itirazı reddeder", () => {
    expect(hata({ eylem: "iptal", aciklama: "a".repeat(1001) })?.aciklama).toMatch(/En fazla 1000/);
    expect(hata({ eylem: "tamamlandi" })).toHaveProperty("eylem");
    expect(hata({ eylem: "kapora_gonder" })).toHaveProperty("eylem");
    expect(hata({ eylem: "itiraz", aciklama: "Yeterince uzun bir gerekçe." })).toHaveProperty("eylem");
    expect(hata({ eylem: "tamamla", surum: "dün" })).toHaveProperty("surum");
  });
});

describe("kaporaSemasi", () => {
  const oku = (ek: Record<string, unknown>) =>
    kaporaSemasi.safeParse({ ...kimlik, gonderim_tarihi: bugun, ...ek });
  const hata = (ek: Record<string, unknown>) => {
    const sonuc = oku(ek);
    return sonuc.success ? null : alanHatalari(sonuc.error);
  };

  it("dekont isteğe bağlıdır; seçilmeyen dosya null olur", () => {
    expect(oku({}).data?.dekont).toBeNull();
    expect(oku({ dekont: new File([], "") }).data?.dekont).toBeNull();
    const dosya = new File(["%PDF-1.4"], "dekont.pdf", { type: "application/pdf" });
    expect(oku({ dekont: dosya }).data?.dekont).toBe(dosya);
  });

  it("tür ve boyutu denetler", () => {
    expect(hata({ dekont: new File(["a"], "a.txt", { type: "text/plain" }) })?.dekont).toMatch(/PDF/);
    const buyuk = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "a.pdf", { type: "application/pdf" });
    expect(hata({ dekont: buyuk })?.dekont).toMatch(/5 MB/);
  });

  it("boş, bozuk ve gelecekteki tarihi Türkçe iletiyle reddeder", () => {
    expect(hata({ gonderim_tarihi: undefined })?.gonderim_tarihi).toMatch(/tarihi seçin/);
    expect(hata({ gonderim_tarihi: "2026-02-31" })?.gonderim_tarihi).toMatch(/gün, ay ve yıl/);
    expect(hata({ gonderim_tarihi: gunEkle(bugun, 1) })?.gonderim_tarihi).toMatch(/bugünden sonra/);
  });
});
