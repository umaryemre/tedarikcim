import type { Metadata } from "next";
import { Suspense } from "react";
import { GirisFormu } from "@/components/kimlik/formlar";
import { SayfaBasligi } from "@/components/ortak/sayfa-basligi";
import { Yukleniyor } from "@/components/ortak/yukleniyor";
import { guvenliYol } from "@/lib/yetki/yollar";

export const metadata: Metadata = { title: "Giriş yap" };

export default function GirisSayfasi({ searchParams }: PageProps<"/giris">) {
  return (
    <>
      <SayfaBasligi baslik="Giriş yap" />
      <Suspense fallback={<Yukleniyor />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/giris">, "searchParams">) {
  const { donus } = await searchParams;
  return <GirisFormu donus={guvenliYol(donus, "") || undefined} />;
}
