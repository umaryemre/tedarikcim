"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { cn } from "cn";
import { SECIM_SINIFI } from "@/components/ortak/alan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GONDERI_TURU_ETIKETI } from "@/lib/etiketler";
import {
  aramaMetni,
  EN_UZUN_ARAMA,
  filtreAdresi,
  filtreOku,
  type AkisFiltresi,
} from "@/lib/gonderi/filtre";

/**
 * Akışın arama ve filtre formu. Seçimler adres çubuğuna yazılır; liste sunucuda
 * çizilir. Telefonda filtreler açılır paneldedir. Betik yüklenmeden de çalışır:
 * form aynı adrese GET ile gider.
 */
export function FiltreCubugu({
  filtre,
  kategoriler,
}: {
  filtre: AkisFiltresi;
  kategoriler: readonly { slug: string; ad: string }[];
}) {
  const id = useId();
  const yonlendirici = useRouter();
  const [bekliyor, gecisBaslat] = useTransition();
  const [acik, setAcik] = useState(false);
  const panelDugmesi = useRef<HTMLButtonElement>(null);
  const [degerler, setDegerler] = useState(filtre);

  // Geri tuşu ya da "temizle" adresi değiştirince alanlar adresle eşitlenir.
  const adres = filtreAdresi(filtre);
  const [oncekiAdres, setOncekiAdres] = useState(adres);
  if (adres !== oncekiAdres) {
    setOncekiAdres(adres);
    setDegerler(filtre);
  }

  const panelSayisi = [filtre.tur, filtre.kategori, filtre.dogrulanmis].filter(Boolean).length;
  const degistir = (ek: Partial<AkisFiltresi>) => setDegerler((onceki) => ({ ...onceki, ...ek }));

  function gonderildi(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    const yeni = { ...degerler, ara: aramaMetni(degerler.ara) };
    setDegerler(yeni);
    if (acik) {
      // Gönder düğmesi panelle birlikte kapanır; odak kaybolmasın.
      setAcik(false);
      panelDugmesi.current?.focus();
    }
    gecisBaslat(() => yonlendirici.push(filtreAdresi(filtreOku({ ...yeni, dogrulanmis: yeni.dogrulanmis ? "1" : "" }))));
  }

  return (
    <form
      role="search"
      aria-label="İlanlarda ara"
      action="/akis"
      onSubmit={gonderildi}
      className="flex flex-col gap-4 rounded-lg border bg-card p-4"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-ara`}>İlanlarda ara</Label>
        <div className="flex gap-2">
          <Input
            id={`${id}-ara`}
            name="ara"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={EN_UZUN_ARAMA}
            placeholder="Örnek: iş tulumu"
            value={degerler.ara}
            onChange={(olay) => degistir({ ara: olay.target.value })}
          />
          <Button type="submit" disabled={bekliyor}>
            <Search aria-hidden />
            {bekliyor ? "Aranıyor…" : "Ara"}
          </Button>
        </div>
      </div>

      <Button
        ref={panelDugmesi}
        type="button"
        variant="outline"
        aria-expanded={acik}
        aria-controls={`${id}-panel`}
        onClick={() => setAcik((onceki) => !onceki)}
        className="sm:hidden"
      >
        <SlidersHorizontal aria-hidden />
        {panelSayisi > 0 ? `Filtreler (${panelSayisi})` : "Filtreler"}
      </Button>

      <div
        id={`${id}-panel`}
        className={cn(
          "grid gap-4 sm:grid sm:grid-cols-[1fr_1fr_auto] sm:items-end",
          !acik && "max-sm:hidden",
        )}
      >
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={`${id}-tur`}>İlan türü</Label>
          <select
            id={`${id}-tur`}
            name="tur"
            value={degerler.tur}
            onChange={(olay) => degistir({ tur: olay.target.value as AkisFiltresi["tur"] })}
            className={SECIM_SINIFI}
          >
            <option value="">Bütün türler</option>
            {Object.entries(GONDERI_TURU_ETIKETI).map(([deger, etiket]) => (
              <option key={deger} value={deger}>
                {etiket}
              </option>
            ))}
          </select>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={`${id}-kategori`}>Kategori</Label>
          <select
            id={`${id}-kategori`}
            name="kategori"
            value={degerler.kategori}
            onChange={(olay) => degistir({ kategori: olay.target.value })}
            className={SECIM_SINIFI}
          >
            <option value="">Bütün kategoriler</option>
            {kategoriler.map(({ slug, ad }) => (
              <option key={slug} value={slug}>
                {ad}
              </option>
            ))}
          </select>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border bg-card px-3 text-sm font-medium has-checked:border-primary has-checked:bg-primary-zemin has-focus-visible:ring-2 has-focus-visible:ring-ring">
          <input
            type="checkbox"
            name="dogrulanmis"
            value="1"
            checked={degerler.dogrulanmis}
            onChange={(olay) => degistir({ dogrulanmis: olay.target.checked })}
            className="size-4 shrink-0 accent-primary outline-none"
          />
          Doğrulanmış firmalar
        </label>
        <Button type="submit" variant="outline" disabled={bekliyor} className="sm:hidden">
          Filtreleri uygula
        </Button>
      </div>
    </form>
  );
}
