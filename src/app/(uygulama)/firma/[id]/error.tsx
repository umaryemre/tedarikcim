"use client";

import { useEffect } from "react";
import { HataDurumu } from "@/components/ortak/hata-durumu";

export default function FirmaHatasi({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <HataDurumu baslikEtiketi="h1" baslik="Firma yüklenemedi" yenidenDene={retry} />;
}
