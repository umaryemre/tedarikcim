import type { Metadata } from "next";
import { ParolaIstegiFormu } from "@/components/kimlik/formlar";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";

export const metadata: Metadata = { title: "Parolamı unuttum" };

export default function ParolaSifirlaSayfasi() {
  return (
    <>
      <SayfaBasligi baslik="Parolamı unuttum">
        E-posta adresinizi yazın, yeni parola belirleyebileceğiniz bir bağlantı gönderelim.
      </SayfaBasligi>
      <ParolaIstegiFormu />
    </>
  );
}
