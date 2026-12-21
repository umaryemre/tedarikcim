"use client";

import { MetinAlani, SecenekGrubu, SecimAlani, UzunMetinAlani } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import { ROL_SECENEKLERI } from "@/components/kimlik/rol-secenekleri";
import { KAPORA_ORANLARI } from "@/lib/etiketler";
import { ILLER } from "@/lib/profil/iller";
import { firmaKaydet, kisiselKaydet, rolleriKaydet } from "@/lib/profil/islemler";
import {
  firmaSemasi,
  kisiselSemasi,
  rolSemasi,
  ureticiFirmaSemasi,
  YETENEKLER,
} from "@/lib/profil/sema";
import type { Firma } from "@/lib/profil/sorgular";

export function KisiselForm({ adSoyad, telefon }: { adSoyad: string; telefon: string | null }) {
  return (
    <IslemFormu
      islem={kisiselKaydet}
      sema={kisiselSemasi}
      gonder="Bilgilerimi kaydet"
      gonderiliyor="Kaydediliyor…"
      dugmeTuru="outline"
    >
      <MetinAlani ad="ad_soyad" etiket="Ad soyad" autoComplete="name" maxLength={120} defaultValue={adSoyad} />
      <MetinAlani
        ad="telefon"
        etiket="Telefon"
        type="tel"
        autoComplete="tel"
        maxLength={17}
        istegeBagli
        yardim="Örnek: 0532 111 22 33"
        defaultValue={telefon ?? ""}
      />
    </IslemFormu>
  );
}

export function RolForm({ roller }: { roller: readonly string[] }) {
  return (
    <IslemFormu
      islem={rolleriKaydet}
      sema={rolSemasi}
      coklu={["roller"]}
      gonder="Hesap türünü kaydet"
      gonderiliyor="Kaydediliyor…"
      dugmeTuru="outline"
    >
      <SecenekGrubu
        ad="roller"
        etiket="Platformu nasıl kullanıyorsunuz?"
        yardim="Menünüz ve yapabileceğiniz işlemler seçiminize göre değişir."
        secenekler={ROL_SECENEKLERI}
        secili={roller}
      />
    </IslemFormu>
  );
}

export function FirmaForm({
  firma,
  uretici,
  adKilitli,
}: {
  firma: Firma | null;
  uretici: boolean;
  adKilitli: boolean;
}) {
  return (
    <IslemFormu
      islem={firmaKaydet}
      sema={uretici ? ureticiFirmaSemasi : firmaSemasi}
      coklu={uretici ? ["yetenekler"] : undefined}
      gonder="Firmayı kaydet"
      gonderiliyor="Kaydediliyor…"
    >
      <MetinAlani
        ad="ad"
        etiket="Firma adı"
        autoComplete="organization"
        maxLength={160}
        defaultValue={firma?.ad}
        readOnly={adKilitli}
        yardim={
          adKilitli
            ? "Ad, vergi levhanızla eşleştirildiği için değiştirilemez."
            : "Vergi levhanızda yazdığı gibi."
        }
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <SecimAlani ad="sehir" etiket="Şehir" secenekler={ILLER} defaultValue={firma?.sehir ?? ""} />
        <MetinAlani ad="ilce" etiket="İlçe" istegeBagli maxLength={60} defaultValue={firma?.ilce ?? ""} />
      </div>
      <UzunMetinAlani
        ad="aciklama"
        etiket="Tanıtım"
        istegeBagli
        maxLength={2000}
        yardim="Ne ürettiğinizi ya da sattığınızı birkaç cümleyle anlatın. Size önerilen talepler ve alıcılara çıkan firma önerileri bu metne göre seçilir."
        defaultValue={firma?.aciklama ?? ""}
      />
      {uretici && (
        <>
          <SecenekGrubu
            ad="kapora_orani"
            etiket="Kapora oranı"
            yardim="Sipariş başında alıcıdan istediğiniz ön ödemenin yüzdesi. Platform para tutmaz; kapora doğrudan size gönderilir."
            tekli
            className="grid-cols-3"
            secenekler={KAPORA_ORANLARI.map((oran) => ({ deger: String(oran), etiket: `%${oran}` }))}
            secili={[String(firma?.kapora_orani ?? 30)]}
          />
          <SecenekGrubu
            ad="yetenekler"
            etiket="Üretim yetenekleri"
            istegeBagli
            className="sm:grid-cols-2"
            secenekler={YETENEKLER.map((yetenek) => ({ deger: yetenek, etiket: yetenek }))}
            secili={firma?.yetenekler ?? []}
          />
        </>
      )}
    </IslemFormu>
  );
}
