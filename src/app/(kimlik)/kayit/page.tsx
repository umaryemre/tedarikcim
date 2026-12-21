import type { Metadata } from "next";
import { KayitFormu } from "@/components/kimlik/formlar";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";

export const metadata: Metadata = { title: "Kayıt ol" };

export default function KayitSayfasi() {
  return (
    <>
      <SayfaBasligi baslik="Kayıt ol">
        Firma bilgilerinizi kayıttan sonra profilinizde ekleyebilirsiniz.
      </SayfaBasligi>
      <KayitFormu />
    </>
  );
}
