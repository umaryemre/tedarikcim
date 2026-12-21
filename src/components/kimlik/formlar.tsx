"use client";

import Link from "next/link";
import { MetinAlani, SecenekGrubu } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import {
  baglantiyiOnayla,
  girisYap,
  kayitOl,
  parolaBaglantisiIste,
  parolayiYenile,
} from "@/lib/kimlik/islemler";
import {
  girisSemasi,
  kayitSemasi,
  onaySemasi,
  parolaIstegiSemasi,
  yeniParolaSemasi,
} from "@/lib/kimlik/sema";
import { ROL_SECENEKLERI } from "./rol-secenekleri";

function Baglanti({ yol, children }: { yol: string; children: string }) {
  return (
    <Link
      href={yol}
      className="inline-flex min-h-11 w-fit items-center rounded-md text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </Link>
  );
}

function EpostaAlani() {
  return (
    <MetinAlani ad="eposta" etiket="E-posta" type="email" autoComplete="email" maxLength={254} />
  );
}

export function GirisFormu({ donus }: { donus?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <IslemFormu islem={girisYap} sema={girisSemasi} gonder="Giriş yap" gonderiliyor="Giriş yapılıyor…">
        {donus && <input type="hidden" name="donus" value={donus} />}
        <EpostaAlani />
        <MetinAlani ad="parola" etiket="Parola" type="password" autoComplete="current-password" />
      </IslemFormu>
      <div className="flex flex-col">
        <Baglanti yol="/parola-sifirla">Parolamı unuttum</Baglanti>
        <Baglanti yol="/kayit">Hesabım yok, kayıt olacağım</Baglanti>
      </div>
    </div>
  );
}

export function KayitFormu() {
  return (
    <div className="flex flex-col gap-4">
      <IslemFormu
        islem={kayitOl}
        sema={kayitSemasi}
        coklu={["roller"]}
        gonder="Kayıt ol"
        gonderiliyor="Kaydediliyor…"
        basariylaKapan
      >
        <SecenekGrubu
          ad="roller"
          etiket="Platformu nasıl kullanacaksınız?"
          yardim="Birden fazla seçebilir, sonradan değiştirebilirsiniz."
          secenekler={ROL_SECENEKLERI}
          secili={[]}
        />
        <MetinAlani ad="ad_soyad" etiket="Ad soyad" autoComplete="name" maxLength={120} />
        <EpostaAlani />
        <MetinAlani
          ad="parola"
          etiket="Parola"
          type="password"
          autoComplete="new-password"
          yardim="En az 8 karakter."
        />
      </IslemFormu>
      <Baglanti yol="/giris">Zaten hesabım var, giriş yapacağım</Baglanti>
    </div>
  );
}

export function ParolaIstegiFormu() {
  return (
    <div className="flex flex-col gap-4">
      <IslemFormu
        islem={parolaBaglantisiIste}
        sema={parolaIstegiSemasi}
        gonder="Bağlantı gönder"
        gonderiliyor="Gönderiliyor…"
        basariylaKapan
      >
        <EpostaAlani />
      </IslemFormu>
      <Baglanti yol="/giris">Giriş sayfasına dön</Baglanti>
    </div>
  );
}

export function YeniParolaFormu() {
  return (
    <div className="flex flex-col gap-4">
      <IslemFormu
        islem={parolayiYenile}
        sema={yeniParolaSemasi}
        gonder="Parolayı kaydet"
        gonderiliyor="Kaydediliyor…"
      >
        <MetinAlani
          ad="parola"
          etiket="Yeni parola"
          type="password"
          autoComplete="new-password"
          yardim="En az 8 karakter. Diğer cihazlardaki oturumlarınız kapanır."
        />
        <MetinAlani
          ad="parola_tekrar"
          etiket="Yeni parola (tekrar)"
          type="password"
          autoComplete="new-password"
        />
      </IslemFormu>
      <Baglanti yol="/parola-sifirla">Yeni bağlantı iste</Baglanti>
    </div>
  );
}

export function OnayFormu({ tokenHash, tur }: { tokenHash: string; tur: "email" | "recovery" }) {
  return (
    <IslemFormu
      islem={baglantiyiOnayla}
      sema={onaySemasi}
      gonder={tur === "email" ? "E-postamı onayla" : "Devam et"}
      gonderiliyor="Denetleniyor…"
    >
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="type" value={tur} />
    </IslemFormu>
  );
}
