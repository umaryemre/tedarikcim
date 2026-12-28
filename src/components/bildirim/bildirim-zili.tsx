"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { cn } from "cn";
import { okunmamisSayisi } from "@/lib/bildirim/liste";
import { sayacYaz } from "@/lib/bildirim/metin";

/** Bu sayfalardaki liste, yeni bildirim gelince kendiliğinden tazelenir. */
const CANLI_LISTELER = ["/bildirimler", "/mesajlar"];

/** Üst menüdeki bildirim bağlantısı ve okunmamış sayacı; sayaç canlı güncellenir. */
export function BildirimZili({ kullaniciId, ilkSayi }: { kullaniciId: string; ilkSayi: number }) {
  const yol = usePathname();
  const router = useRouter();
  const [sayi, setSayi] = useState(ilkSayi);
  const guncelYol = useRef(yol);

  useEffect(() => {
    guncelYol.current = yol;
  }, [yol]);

  useEffect(() => {
    let kapandi = false;
    let birak: (() => void) | undefined;
    let zamanlayici: ReturnType<typeof setTimeout> | undefined;

    async function baglan() {
      const { tarayiciIstemcisi } = await import("@/lib/supabase/tarayici");
      if (kapandi) return;
      const istemci = tarayiciIstemcisi();
      const say = async () => {
        const acik = guncelYol.current;
        const yeni = await okunmamisSayisi(
          istemci,
          kullaniciId,
          acik.startsWith("/mesajlar/") ? acik : undefined,
        );
        if (!kapandi && yeni !== null) setSayi(yeni);
      };
      // Art arda gelen olaylar tek sorguda birleşir.
      const degisti = () => {
        clearTimeout(zamanlayici);
        zamanlayici = setTimeout(() => {
          void say();
          if (CANLI_LISTELER.includes(guncelYol.current)) router.refresh();
        }, 300);
      };
      const kanal = istemci
        .channel(`bildirimler:${kullaniciId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "bildirimler",
            filter: `kullanici_id=eq.${kullaniciId}`,
          },
          degisti,
        )
        .on("system", {}, ({ extension, status }: { extension?: string; status?: string }) => {
          if (extension === "postgres_changes" && status === "ok" && !kapandi) void say();
        });
      birak = () => void istemci.removeChannel(kanal);
      await istemci.realtime.setAuth();
      if (!kapandi) kanal.subscribe();
    }

    // Canlı bağlantı kurulamazsa sayaç, sayfa yenilenince güncellenir.
    baglan().catch(() => undefined);
    return () => {
      kapandi = true;
      clearTimeout(zamanlayici);
      birak?.();
    };
  }, [kullaniciId, router]);

  const etkin = yol === "/bildirimler";
  return (
    <Link
      href="/bildirimler"
      aria-current={etkin ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-sm font-medium text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        etkin && "text-foreground underline decoration-primary decoration-2 underline-offset-8",
      )}
    >
      <Bell aria-hidden className="size-4" />
      <span className="sr-only sm:not-sr-only">Bildirimler</span>
      {sayi > 0 && (
        <span className="rounded-md bg-primary px-2 text-primary-foreground tabular-nums">
          {sayacYaz(sayi)}
          <span className="sr-only"> okunmamış</span>
        </span>
      )}
    </Link>
  );
}
