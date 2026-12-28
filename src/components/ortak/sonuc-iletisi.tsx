"use client";

import { useEffect } from "react";
import { CircleCheck } from "lucide-react";

/**
 * Kayıttan sonra yönlendirilen sayfadaki sonuç iletisi. Adresteki `sonuc`
 * silinir; sayfa yenilenince ya da ilan kapatılınca eski ileti yinelenmez.
 */
export function SonucIletisi({ children }: { children: string }) {
  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  return (
    <p role="status" className="flex gap-2 rounded-lg border border-success bg-success-zemin p-4">
      <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
      {children}
    </p>
  );
}
