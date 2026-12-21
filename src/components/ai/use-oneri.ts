"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { z } from "zod";
import { AI_HATASI, hataYanitiSemasi, olaySemasi, type Olay } from "@/lib/ai/sema";

export type OneriDurumu<T> =
  | { ad: "bos" }
  | { ad: "bekliyor"; satirlar: string[] }
  | { ad: "hazir"; veri: T }
  | { ad: "hata"; hata: string }
  | { ad: "iptal" };

/** Akan yanıtı satır satır okur; her satır bir olaydır. */
async function* olaylar<T>(govde: ReadableStream<Uint8Array<ArrayBuffer>>, veri: z.ZodType<T>) {
  const sema = olaySemasi(veri);
  const okuyucu = govde.pipeThrough(new TextDecoderStream()).getReader();
  let kalan = "";
  while (true) {
    const { done, value } = await okuyucu.read();
    if (done) return;
    const satirlar = (kalan + value).split("\n");
    kalan = satirlar.pop()!;
    for (const satir of satirlar) yield sema.parse(JSON.parse(satir)) as Olay<T>;
  }
}

/**
 * Öneri isteği: akış, iptal ve hata. Forma hiç dokunmaz; iptalde ve hatada
 * yazılanlar yerinde kalır. Sayfadan çıkılınca istek kesilir.
 */
export function useOneri<T>({
  adres,
  sema,
  kalanDegisti,
}: {
  adres: string;
  sema: z.ZodType<T>;
  kalanDegisti: (kalan: number) => void;
}) {
  const [durum, setDurum] = useState<OneriDurumu<T>>({ ad: "bos" });
  const istek = useRef<AbortController | null>(null);

  useEffect(() => () => istek.current?.abort(), []);

  const iste = useCallback(
    async (govde: unknown) => {
      if (istek.current) return;
      const denetleyici = new AbortController();
      istek.current = denetleyici;
      setDurum({ ad: "bekliyor", satirlar: [] });
      try {
        const yanit = await fetch(adres, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(govde),
          signal: denetleyici.signal,
        });
        if (!yanit.ok || !yanit.body) {
          const { hata, kotaDoldu } = hataYanitiSemasi.parse(await yanit.json());
          // Kota iletisini kutu kendisi gösterir.
          if (kotaDoldu) kalanDegisti(0);
          setDurum(kotaDoldu ? { ad: "bos" } : { ad: "hata", hata });
          return;
        }
        let bitti = false;
        for await (const olay of olaylar(yanit.body, sema)) {
          if (olay.tur === "ilerleme") setDurum({ ad: "bekliyor", satirlar: olay.satirlar });
          else {
            bitti = true;
            if (olay.tur === "sonuc") {
              kalanDegisti(olay.kalan);
              setDurum({ ad: "hazir", veri: olay.veri });
            } else setDurum({ ad: "hata", hata: olay.hata });
          }
        }
        if (!bitti) setDurum({ ad: "hata", hata: AI_HATASI });
      } catch {
        setDurum(denetleyici.signal.aborted ? { ad: "iptal" } : { ad: "hata", hata: AI_HATASI });
      } finally {
        istek.current = null;
      }
    },
    [adres, sema, kalanDegisti],
  );

  return {
    durum,
    iste,
    iptal: () => istek.current?.abort(),
    hataGoster: (hata: string) => setDurum({ ad: "hata", hata }),
    temizle: () => setDurum({ ad: "bos" }),
  };
}
