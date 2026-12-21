"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { ImageOff, ImagePlus, X } from "lucide-react";
import { useAlanHatasi } from "@/components/ortak/islem-formu";
import { Button } from "@/components/ui/button";
import { gorseliKucult } from "@/lib/gonderi/gorsel-kucult";
import { EN_COK_GORSEL, GORSEL_TURLERI } from "@/lib/gonderi/kurallar";

type Mevcut = { id: string; adres: string | null };
type Yeni = { id: string; dosya: File; adres: string };

/**
 * Görsel seçimi. Seçilen dosya tarayıcıda küçültülür; forma özgün dosya değil
 * küçültülmüş hali girer. Düzenlemede kalan görseller kimlikleriyle gönderilir.
 */
export function GorselAlani({
  mevcut = [],
  enCok = EN_COK_GORSEL,
  gorunenYer = "akıştaki kartta",
  hazirlaniyor,
  setHazirlaniyor,
}: {
  mevcut?: readonly Mevcut[];
  enCok?: number;
  /** İlk görselin göründüğü yer; yardım metninde geçer. */
  gorunenYer?: string;
  hazirlaniyor: boolean;
  setHazirlaniyor: (hazirlaniyor: boolean) => void;
}) {
  const id = useId();
  const hata = useAlanHatasi("gorseller");
  const [kalan, setKalan] = useState(mevcut);
  const [yeniler, setYeniler] = useState<Yeni[]>([]);
  const [uyari, setUyari] = useState<string | null>(null);
  const formAlani = useRef<HTMLInputElement>(null);
  const adresler = useRef(new Set<string>());
  const bosYer = enCok - kalan.length - yeniler.length;

  // Formun göndereceği dosya alanı listeyle eş tutulur.
  useEffect(() => {
    const tasiyici = new DataTransfer();
    for (const { dosya } of yeniler) tasiyici.items.add(dosya);
    if (formAlani.current) formAlani.current.files = tasiyici.files;
  }, [yeniler]);

  useEffect(() => {
    const acik = adresler.current;
    return () => acik.forEach((adres) => URL.revokeObjectURL(adres));
  }, []);

  async function secildi(olay: ChangeEvent<HTMLInputElement>) {
    const secilen = Array.from(olay.target.files ?? []);
    // Aynı dosya çıkarılıp yeniden seçilebilsin.
    olay.target.value = "";
    if (secilen.length === 0) return;

    setHazirlaniyor(true);
    const eklenen: Yeni[] = [];
    let acilmayan = 0;
    // Sırayla küçültülür; büyük fotoğraflar telefonda belleği doldurmasın.
    for (const dosya of secilen.slice(0, bosYer)) {
      const kucuk = await gorseliKucult(dosya);
      if (!kucuk) {
        acilmayan += 1;
        continue;
      }
      const adres = URL.createObjectURL(kucuk);
      adresler.current.add(adres);
      eklenen.push({ id: adres, dosya: kucuk, adres });
    }
    setYeniler((onceki) => [...onceki, ...eklenen]);
    setUyari(
      [
        acilmayan > 0 && `${acilmayan} dosya görsel olarak açılamadı. JPG ya da PNG seçin.`,
        secilen.length > bosYer &&
          `En fazla ${enCok} görsel eklenebilir; fazlası alınmadı.`,
      ]
        .filter(Boolean)
        .join(" ") || null,
    );
    setHazirlaniyor(false);
  }

  function cikar(cikan: string) {
    setKalan((onceki) => onceki.filter((gorsel) => gorsel.id !== cikan));
    setYeniler((onceki) => onceki.filter((gorsel) => gorsel.id !== cikan));
    if (adresler.current.delete(cikan)) URL.revokeObjectURL(cikan);
    setUyari(null);
  }

  const gorunen = [...kalan, ...yeniler];
  const ileti = hata ?? uyari;
  return (
    <div className="flex flex-col gap-4">
      {kalan.map((gorsel) => (
        <input key={gorsel.id} type="hidden" name="kalan_gorsel" value={gorsel.id} />
      ))}
      <input ref={formAlani} type="file" name="gorseller" multiple hidden />

      {gorunen.length > 0 && (
        <ul aria-label="Eklenen görseller" className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {gorunen.map((gorsel, sira) => (
            <li
              key={gorsel.id}
              className="relative flex aspect-square items-center justify-center overflow-hidden rounded-md border bg-muted"
            >
              {gorsel.adres ? (
                <Image
                  src={gorsel.adres}
                  alt={`Görsel ${sira + 1}`}
                  fill
                  sizes="(min-width: 640px) 200px, 50vw"
                  unoptimized={gorsel.adres.startsWith("blob:")}
                  className="object-cover"
                />
              ) : (
                <ImageOff aria-label={`Görsel ${sira + 1} yüklenemedi`} className="size-8 text-muted-foreground" />
              )}
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Görsel ${sira + 1}: çıkar`}
                onClick={() => cikar(gorsel.id)}
                className="absolute top-2 right-2"
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {bosYer > 0 && (
        <label className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium hover:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring sm:w-fit">
          <ImagePlus aria-hidden className="size-4" />
          {hazirlaniyor ? "Görseller küçültülüyor…" : "Görsel ekle"}
          <input
            type="file"
            multiple={enCok > 1}
            accept={GORSEL_TURLERI.join(",")}
            disabled={hazirlaniyor}
            onChange={secildi}
            aria-invalid={Boolean(hata)}
            aria-describedby={`${id}-yardim${ileti ? ` ${id}-ileti` : ""}`}
            className="sr-only"
          />
        </label>
      )}
      <p id={`${id}-yardim`} className="text-sm text-muted-foreground">
        JPG ya da PNG, en fazla {enCok} görsel. {enCok > 1 ? "İlk görsel" : "Görsel"} {gorunenYer}{" "}
        görünür. Yüklenmeden önce küçültülür.
      </p>
      {ileti && (
        <p id={`${id}-ileti`} role="alert" className="text-sm text-destructive">
          {ileti}
        </p>
      )}
    </div>
  );
}
