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
import { unstable_rethrow } from "next/navigation";
import { CircleAlert, CircleCheck } from "lucide-react";
import type { z } from "zod";
import {
  ALAN_HATASI,
  BAGLANTI_YOK,
  alanHatalari,
  formVerisi,
  type AlanHatalari,
  type Sonuc,
} from "@/lib/form/sonuc";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

const HataBaglami = createContext<AlanHatalari>({});

/** Alan bileşenleri kendi hatasını buradan okur. */
export function useAlanHatasi(ad: string): string | undefined {
  return use(HataBaglami)[ad];
}

export type Onay = { soru: string; sonuc: string; onayla: string };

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
  /** Verilirse, alanlar geçerliyse göndermeden önce onay penceresi açılır. */
  onay?: (veri: FormData) => Onay;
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
  onay,
  children,
}: IslemFormuProps) {
  // Betik yüklenmeden gönderilen form doğrudan sunucu işlemine gider (aşağıdaki `action`).
  const [betiksizSonuc, betiksizGonder] = useActionState(islem, null);
  // Betikle gönderimde istek kopar ya da sunucu yanıt vermezse hata sınırına düşülmez:
  // form ve yazılanlar yerinde kalır, ileti gösterilir.
  const [betikliSonuc, calistir, bekliyor] = useActionState(
    async (onceki: Sonuc | null, veri: FormData): Promise<Sonuc> => {
      try {
        return await islem(onceki, veri);
      } catch (hata) {
        unstable_rethrow(hata);
        return { tamam: false, hata: BAGLANTI_YOK };
      }
    },
    null,
  );
  const sonuc = betikliSonuc ?? betiksizSonuc;
  const [tarayiciHatalari, setTarayiciHatalari] = useState<AlanHatalari | null>(null);
  const [onayBekleyen, setOnayBekleyen] = useState<{ veri: FormData; metin: Onay } | null>(null);
  const form = useRef<HTMLFormElement>(null);

  const sunucuHatalari = sonuc && !sonuc.tamam ? sonuc.alanHatalari : undefined;
  const hatalar = tarayiciHatalari ?? sunucuHatalari ?? {};
  const genelHata = tarayiciHatalari ? ALAN_HATASI : sonuc && !sonuc.tamam ? sonuc.hata : null;

  useEffect(() => {
    if (tarayiciHatalari || sunucuHatalari) {
      const alan = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
      // Yıldızlı puanda hata grubun üstündedir; odak ilk seçeneğe gider.
      (alan?.matches("fieldset") ? alan.querySelector("input") : alan)?.focus();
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
    if (onay) setOnayBekleyen({ veri, metin: onay(veri) });
    else startTransition(() => calistir(veri));
  }

  const basari = sonuc?.tamam && !tarayiciHatalari && !bekliyor && (
    <p role="status" className="flex gap-2 rounded-lg border border-success bg-success-zemin p-4">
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
        action={betiksizGonder}
        onSubmit={gonderildi}
        noValidate
        className="flex flex-col gap-6"
      >
        {children}
        {genelHata && !bekliyor && (
          <p role="alert" className="flex gap-2 rounded-lg border border-destructive bg-destructive-zemin p-4 text-destructive">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            {genelHata}
          </p>
        )}
        {basari}
        <Button type="submit" variant={dugmeTuru} disabled={bekliyor || hazirlaniyor} className="w-full sm:w-fit">
          {bekliyor ? gonderiliyor : gonder}
        </Button>
      </form>
      {onayBekleyen && (
        <AlertDialog open onOpenChange={(acik) => !acik && setOnayBekleyen(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{onayBekleyen.metin.soru}</AlertDialogTitle>
              <AlertDialogDescription>{onayBekleyen.metin.sonuc}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Vazgeç</AlertDialogCancel>
              <AlertDialogAction
                variant={dugmeTuru}
                onClick={() => startTransition(() => calistir(onayBekleyen.veri))}
              >
                {onayBekleyen.metin.onayla}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </HataBaglami>
  );
}
