"use client";

import { useEffect } from "react";
import { HataDurumu } from "@/components/ortak/hata-durumu";

export default function MesajlarHatasi({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <HataDurumu baslikEtiketi="h1" baslik="Mesajlar yüklenemedi" yenidenDene={retry} />;
}
