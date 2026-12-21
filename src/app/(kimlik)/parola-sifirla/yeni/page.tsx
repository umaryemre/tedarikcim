import type { Metadata } from "next";
import { YeniParolaFormu } from "@/components/kimlik/formlar";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";

export const metadata: Metadata = { title: "Yeni parola" };

export default function YeniParolaSayfasi() {
  return (
    <>
      <SayfaBasligi baslik="Yeni parola belirleyin" />
      <YeniParolaFormu />
    </>
  );
}
