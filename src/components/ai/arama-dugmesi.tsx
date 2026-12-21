"use client";

import { useFormStatus } from "react-dom";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Arama sürerken kilitlenir; aynı arama iki kez gönderilmez. */
export function AramaDugmesi() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      <Search aria-hidden />
      {pending ? "Aranıyor…" : "Ara"}
    </Button>
  );
}
