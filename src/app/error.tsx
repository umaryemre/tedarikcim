"use client";

import Link from "next/link";
import { useEffect } from "react";
import { HataDurumu } from "@/components/ortak/hata-durumu";
import { Button } from "@/components/ui/button";

/**
 * Beklenmeyen hata. Yayında Next.js sunucu hatasının iletisini tarayıcıya göndermez
 * (yalnızca `digest`); burada da teknik ayrıntı gösterilmez.
 */
export default function Hata({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <HataDurumu
      baslikEtiketi="h1"
      baslik="Bu sayfa yüklenemedi"
      yenidenDene={retry}
      ikincilEylem={
        <Button asChild variant="outline">
          <Link href="/">Ana sayfaya dön</Link>
        </Button>
      }
    />
  );
}
