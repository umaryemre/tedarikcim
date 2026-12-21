import type { Metadata } from "next";
import Link from "next/link";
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
      <p className="text-sm text-muted-foreground">
        Kayıt olarak{" "}
        <Link href="/kullanim-kosullari" className="text-primary underline underline-offset-4">
          kullanım koşullarını
        </Link>{" "}
        kabul etmiş olursunuz. Kişisel verilerinizin nasıl işlendiği{" "}
        <Link href="/kvkk" className="text-primary underline underline-offset-4">
          KVKK aydınlatma metninde
        </Link>{" "}
        anlatılır.
      </p>
    </>
  );
}
