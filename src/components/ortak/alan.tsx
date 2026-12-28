"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "cn";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAlanHatasi } from "./islem-formu";

type AlanBilgisi = {
  /** Form alanının adı; hata iletisi bu adla bulunur. */
  ad: string;
  /** Aynı adın yinelendiği satırlarda hatanın anahtarı: `parca_ad.1`. */
  hataAdi?: string;
  etiket: string;
  yardim?: ReactNode;
  /** Zorunlu olmayan alanın etiketine "(isteğe bağlı)" yazılır. */
  istegeBagli?: boolean;
};

type AlanProps = AlanBilgisi & {
  children: (nitelikler: {
    id: string;
    name: string;
    required: boolean;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
};

function IstegeBagli() {
  return <span className="font-normal text-muted-foreground">(isteğe bağlı)</span>;
}

function AltMetinler({ id, yardim, hata }: { id: string; yardim?: ReactNode; hata?: string }) {
  return (
    <>
      {yardim && (
        <p id={`${id}-yardim`} className="text-sm text-muted-foreground">
          {yardim}
        </p>
      )}
      {hata && (
        <p id={`${id}-hata`} className="text-sm text-destructive">
          {hata}
        </p>
      )}
    </>
  );
}

function tanimlayan(id: string, yardim: ReactNode, hata?: string): string | undefined {
  return [yardim && `${id}-yardim`, hata && `${id}-hata`].filter(Boolean).join(" ") || undefined;
}

/** Bütün form alanlarının ortak kalıbı: etiket, alan, yardım metni, hata. */
export function Alan({ ad, hataAdi = ad, etiket, yardim, istegeBagli = false, children }: AlanProps) {
  const id = useId();
  const hata = useAlanHatasi(hataAdi);
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>
        {etiket} {istegeBagli && <IstegeBagli />}
      </Label>
      {children({
        id,
        name: ad,
        required: !istegeBagli,
        "aria-invalid": Boolean(hata),
        "aria-describedby": tanimlayan(id, yardim, hata),
      })}
      <AltMetinler id={id} yardim={yardim} hata={hata} />
    </div>
  );
}

type OrtakNitelik = "id" | "name" | "required" | "aria-invalid" | "aria-describedby";

export function MetinAlani({
  ad,
  hataAdi,
  etiket,
  yardim,
  istegeBagli,
  ...girdi
}: AlanBilgisi & Omit<ComponentProps<"input">, OrtakNitelik>) {
  return (
    <Alan ad={ad} hataAdi={hataAdi} etiket={etiket} yardim={yardim} istegeBagli={istegeBagli}>
      {(nitelikler) => <Input {...girdi} {...nitelikler} />}
    </Alan>
  );
}

export function UzunMetinAlani({
  ad,
  hataAdi,
  etiket,
  yardim,
  istegeBagli,
  ...girdi
}: AlanBilgisi & Omit<ComponentProps<"textarea">, OrtakNitelik>) {
  return (
    <Alan ad={ad} hataAdi={hataAdi} etiket={etiket} yardim={yardim} istegeBagli={istegeBagli}>
      {(nitelikler) => <Textarea {...girdi} {...nitelikler} />}
    </Alan>
  );
}

/** Açılır listenin görünümü; form dışındaki filtre de kullanır. */
export const SECIM_SINIFI =
  "h-11 w-full rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive";

export function SecimAlani({
  ad,
  hataAdi,
  etiket,
  yardim,
  istegeBagli,
  secenekler,
  ...girdi
}: AlanBilgisi & { secenekler: readonly (string | Secenek)[] } & Omit<
    ComponentProps<"select">,
    OrtakNitelik | "children"
  >) {
  return (
    <Alan ad={ad} hataAdi={hataAdi} etiket={etiket} yardim={yardim} istegeBagli={istegeBagli}>
      {(nitelikler) => (
        <select
          {...girdi}
          {...nitelikler}
          className={SECIM_SINIFI}
        >
          <option value="">Seçin</option>
          {secenekler
            .map((secenek) =>
              typeof secenek === "string" ? { deger: secenek, etiket: secenek } : secenek,
            )
            .map((secenek) => (
              <option key={secenek.deger} value={secenek.deger}>
                {secenek.etiket}
              </option>
            ))}
        </select>
      )}
    </Alan>
  );
}

export type Secenek = { deger: string; etiket: string; aciklama?: string };

/** Onay kutusu (çoklu) ya da seçenek düğmesi (tekli) grubu. */
export function SecenekGrubu({
  ad,
  etiket,
  yardim,
  istegeBagli,
  secenekler,
  secili,
  tekli = false,
  degisti,
  className,
}: AlanBilgisi & {
  secenekler: readonly Secenek[];
  secili: readonly string[];
  tekli?: boolean;
  /** Seçim değişince çağrılır; seçime göre başka alan açıp kapatmak içindir. */
  degisti?: (deger: string) => void;
  className?: string;
}) {
  const id = useId();
  const hata = useAlanHatasi(ad);
  return (
    <fieldset aria-describedby={tanimlayan(id, yardim, hata)} className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">
        {etiket} {istegeBagli && <IstegeBagli />}
      </legend>
      <div className={cn("grid gap-2", className)}>
        {secenekler.map((secenek) => (
          <label
            key={secenek.deger}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border bg-card px-3 py-2 has-checked:border-primary has-checked:bg-primary-zemin has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type={tekli ? "radio" : "checkbox"}
              name={ad}
              value={secenek.deger}
              defaultChecked={secili.includes(secenek.deger)}
              onChange={degisti && (() => degisti(secenek.deger))}
              aria-invalid={Boolean(hata)}
              className="size-4 shrink-0 accent-primary outline-none"
            />
            <span className="flex flex-col">
              {secenek.etiket}
              {secenek.aciklama && (
                <span className="text-sm text-muted-foreground">{secenek.aciklama}</span>
              )}
            </span>
          </label>
        ))}
      </div>
      <AltMetinler id={id} yardim={yardim} hata={hata} />
    </fieldset>
  );
}
