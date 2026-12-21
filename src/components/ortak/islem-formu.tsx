"use client";

import {
  createContext,
  startTransition,
  use,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import type { z } from "zod";
import { ALAN_HATASI, alanHatalari, formVerisi, type AlanHatalari, type Sonuc } from "@/lib/form/sonuc";
import { Button } from "@/components/ui/button";

const HataBaglami = createContext<AlanHatalari>({});

/** Alan bileşenleri kendi hatasını buradan okur. */
export function useAlanHatasi(ad: string): string | undefined {
  return use(HataBaglami)[ad];
}

type IslemFormuProps = {
  islem: (onceki: Sonuc | null, form: FormData) => Promise<Sonuc>;
  /** Sunucudaki şemanın aynısı; göndermeden önce tarayıcıda da çalışır. */
  sema: z.ZodType;
  /** Birden fazla değer alan alanlar (onay kutuları). */
  coklu?: readonly string[];
  gonder: ReactNode;
  gonderiliyor: string;
  /** Başarılı sonuçta form yerine yalnızca ileti gösterilir. */
  basariylaKapan?: boolean;
  dugmeTuru?: "default" | "destructive" | "outline";
  /** Dosya hazırlanırken gönderimi bekletir. */
  hazirlaniyor?: boolean;
  children: ReactNode;
};

export function IslemFormu({
  islem,
  sema,
  coklu,
  gonder,
  gonderiliyor,
  basariylaKapan = false,
  dugmeTuru = "default",
  hazirlaniyor = false,
  children,
}: IslemFormuProps) {
  const [sonuc, calistir, bekliyor] = useActionState(islem, null);
  const [tarayiciHatalari, setTarayiciHatalari] = useState<AlanHatalari | null>(null);
  const form = useRef<HTMLFormElement>(null);

  const sunucuHatalari = sonuc && !sonuc.tamam ? sonuc.alanHatalari : undefined;
  const hatalar = tarayiciHatalari ?? sunucuHatalari ?? {};
  const genelHata = tarayiciHatalari ? ALAN_HATASI : sonuc && !sonuc.tamam ? sonuc.hata : null;

  useEffect(() => {
    if (tarayiciHatalari || sunucuHatalari) {
      form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    }
  }, [tarayiciHatalari, sunucuHatalari]);

  function gonderildi(olay: FormEvent<HTMLFormElement>) {
    // Elle gönderilir: React, action bitince formu sıfırlar ve yazılanlar kaybolurdu.
    olay.preventDefault();
    if (bekliyor || hazirlaniyor) return;
    const veri = new FormData(olay.currentTarget);
    const girdi = sema.safeParse(formVerisi(veri, coklu));
    if (!girdi.success) {
      setTarayiciHatalari(alanHatalari(girdi.error));
      return;
    }
    setTarayiciHatalari(null);
    startTransition(() => calistir(veri));
  }

  const basari = sonuc?.tamam && !tarayiciHatalari && !bekliyor && (
    <p role="status" className="flex gap-2 rounded-lg border p-4">
      <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
      {sonuc.veri}
    </p>
  );
  if (basari && basariylaKapan) return basari;

  return (
    <HataBaglami value={hatalar}>
      {/* action, betik yüklenmeden gönderilen formu da sunucu işlemine (POST) götürür. */}
      <form
        ref={form}
        action={calistir}
        onSubmit={gonderildi}
        noValidate
        className="flex flex-col gap-6"
      >
        {children}
        {genelHata && !bekliyor && (
          <p role="alert" className="flex gap-2 text-destructive">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            {genelHata}
          </p>
        )}
        {basari}
        <Button type="submit" variant={dugmeTuru} disabled={bekliyor || hazirlaniyor} className="w-full sm:w-fit">
          {bekliyor ? gonderiliyor : gonder}
        </Button>
      </form>
    </HataBaglami>
  );
}
