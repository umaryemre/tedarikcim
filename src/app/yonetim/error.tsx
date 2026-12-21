"use client";

import { useEffect } from "react";
import { HataDurumu } from "@/components/ortak/hata-durumu";

export default function YonetimHatasi({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <HataDurumu baslikEtiketi="h1" baslik="Bu yönetim sayfası yüklenemedi" yenidenDene={retry} />;
}
