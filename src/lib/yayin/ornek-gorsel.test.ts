import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { dosyaTuruBul } from "@/lib/dogrulama/kurallar";
import { betikGorseliMi, gorselYolu, karar } from "../../../scripts/ornek-gorsel-yukle.mjs";

const KLASOR = join(process.cwd(), "supabase", "ornek-gorseller");
type Oge = { dosya: string; ilanlar?: string[]; urunler?: string[] };
const liste: Oge[] = JSON.parse(readFileSync(join(KLASOR, "liste.json"), "utf8"));
const seed = readFileSync(join(process.cwd(), "supabase", "seed.sql"), "utf8");
const SAHIP = "0b8f2c1e-5a4d-4c3b-9f6e-1a2b3c4d5e6f";

describe("örnek görsel betiği", () => {
  it("aynı kayıt ve fotoğraf için aynı, veritabanının kabul ettiği yolu üretir", () => {
    const yol = gorselYolu(SAHIP, "Bulgur 25 kg çuval", Buffer.from("a"));
    expect(yol).toBe(gorselYolu(SAHIP, "Bulgur 25 kg çuval", Buffer.from("a")));
    expect(yol).not.toBe(gorselYolu(SAHIP, "Bulgur 25 kg çuval", Buffer.from("b")));
    expect(yol).toMatch(new RegExp(`^${SAHIP}/[0-9a-f-]{36}\\.(jpg|png)$`));
    expect(betikGorseliMi(yol)).toBe(true);
  });

  it("yerinde duran ve kullanıcının koyduğu görsele dokunmaz", () => {
    const eski = gorselYolu(SAHIP, "x", Buffer.from("a"));
    const yeni = gorselYolu(SAHIP, "x", Buffer.from("b"));
    expect(karar(undefined, yeni)).toBe("yukle");
    expect(karar(eski, yeni)).toBe("yukle");
    expect(karar(yeni, yeni)).toBe("ayni");
    expect(karar(`${SAHIP}/${SAHIP}.jpg`, yeni)).toBe("kullanicinin");
  });
});

describe("örnek görsel listesi", () => {
  const metin = (ad: string, son: string) => {
    const bas = seed.indexOf(`${ad} constant text[]`);
    return seed.slice(bas, seed.indexOf(son, bas));
  };
  const urunler = [...metin("urunler", "];").matchAll(/'([^']+)'/g)].map(([, ad]) => ad);
  const talepler = [...metin("talepler", "];").matchAll(/'[a-z_]+\|([^|]+)\|/g)].map(([, ad]) => ad);

  it("örnek verideki her ürün ve ilanın tek fotoğrafı vardır", () => {
    expect(urunler).toHaveLength(30);
    expect(talepler).toHaveLength(30);
    expect(liste.flatMap((oge) => oge.urunler ?? []).toSorted()).toEqual(urunler.toSorted());
    const stokIlanlari = urunler.filter((_, sira) => sira % 3 === 0).map((ad) => `${ad} stoktan satış`);
    expect(liste.flatMap((oge) => oge.ilanlar ?? []).toSorted()).toEqual(
      [...talepler, ...stokIlanlari, "Elektrikli yükselen masa"].toSorted(),
    );
  });

  it("dosyalar JPEG'dir, 200 KB'ı geçmez, EXIF taşımaz ve kaynağı belgelidir", () => {
    const belge = readFileSync(join(process.cwd(), "docs", "GORSELLER.md"), "utf8");
    for (const { dosya } of liste) {
      const yol = join(KLASOR, dosya);
      expect(existsSync(yol), dosya).toBe(true);
      expect(statSync(yol).size, dosya).toBeLessThan(200 * 1024);
      const icerik = readFileSync(yol);
      expect(dosyaTuruBul(icerik)?.uzanti, dosya).toBe("jpg");
      expect(icerik.includes("Exif\0"), dosya).toBe(false);
      expect(belge, dosya).toContain(`\`${dosya}\``);
    }
  });
});
