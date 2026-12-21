import { describe, expect, it } from "vitest";
import { alanHatalari, formVerisi } from "@/lib/form/sonuc";
import { basvuruSemasi, retSemasi } from "./sema";

function form(vergiNo: string, dosya: File): FormData {
  const veri = new FormData();
  veri.set("vergi_no", vergiNo);
  veri.set("vergi_dairesi", "Bursa Vergi Dairesi");
  veri.set("levha", dosya);
  return veri;
}
const dosya = (bayt: number, tur = "application/pdf") =>
  new File([new Uint8Array(bayt)], "levha.pdf", { type: tur });
const hatalar = (veri: FormData) => {
  const sonuc = basvuruSemasi.safeParse(formVerisi(veri));
  return sonuc.success ? {} : alanHatalari(sonuc.error);
};

describe("basvuruSemasi", () => {
  it("boşluklu vergi numarasını temizleyip kabul eder", () => {
    expect(basvuruSemasi.parse(formVerisi(form("123 456 7890", dosya(10)))).vergi_no).toBe("1234567890");
  });

  it("geçersiz numarayı Türkçe alan hatasıyla reddeder", () => {
    expect(hatalar(form("1234567891", dosya(10))).vergi_no).toContain("geçerli değil");
    expect(hatalar(form("", dosya(10))).vergi_no).toBe("Vergi numaranızı yazın.");
  });

  it("dosya boyutunu ve türünü denetler", () => {
    expect(hatalar(form("1234567890", dosya(0))).levha).toBe("Vergi levhanızı seçin.");
    expect(hatalar(form("1234567890", dosya(5 * 1024 * 1024)))).toEqual({});
    expect(hatalar(form("1234567890", dosya(5 * 1024 * 1024 + 1))).levha).toContain("5 MB");
    expect(hatalar(form("1234567890", dosya(10, "text/html"))).levha).toContain("PDF, JPG");
  });
});

it("ret gerekçesi zorunludur", () => {
  const sonuc = retSemasi.safeParse({ basvuru_id: crypto.randomUUID(), ret_gerekcesi: "  kısa " });
  expect(sonuc.success).toBe(false);
});
