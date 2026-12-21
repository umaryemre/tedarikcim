"use client";

import { SecenekGrubu, UzunMetinAlani } from "@/components/ortak/alan";
import { IslemFormu } from "@/components/ortak/islem-formu";
import { EN_COK_ACIKLAMA } from "@/lib/anlasma/kurallar";
import { ilanKarariVer } from "@/lib/yonetim/islemler";
import { ilanKarariSemasi } from "@/lib/yonetim/sema";

const SECENEKLER = [
  {
    deger: "kaldir",
    etiket: "İlanı yayından kaldır",
    aciklama: "Akıştan ve aramadan çıkar, bağlantısı kapanır, bekleyen teklifleri reddedilir.",
  },
  {
    deger: "yersiz",
    etiket: "Şikâyeti yersiz bul",
    aciklama: "İlan olduğu gibi kalır, bekleyen şikâyetler kapanır.",
  },
];

/** Yöneticinin ilan hakkındaki gerekçeli kararı. */
export function IlanKararFormu({
  gonderiId,
  sonSikayet,
}: {
  gonderiId: string;
  /** Bekleyen en yeni şikâyetin zamanı; yoksa yalnızca kaldırma seçilebilir. */
  sonSikayet: string | null;
}) {
  return (
    <IslemFormu
      islem={ilanKarariVer}
      sema={ilanKarariSemasi}
      gonder="Kararı ver"
      gonderiliyor="Kaydediliyor…"
      onay={(veri) =>
        veri.get("karar") === "kaldir"
          ? {
              soru: "İlan yayından kaldırılsın mı?",
              sonuc:
                "Bu karar geri alınamaz. İlan sahibi gerekçenizi görür, ilanı düzenleyemez ve yeniden açamaz.",
              onayla: "Evet, kaldır",
            }
          : {
              soru: "Şikâyetler yersiz bulunsun mu?",
              sonuc: "Bu karar geri alınamaz. Şikâyet edenler gerekçenizi görür; ilan olduğu gibi kalır.",
              onayla: "Evet, şikâyetleri kapat",
            }
      }
    >
      <input type="hidden" name="gonderi_id" value={gonderiId} />
      {sonSikayet && <input type="hidden" name="son" value={sonSikayet} />}
      <SecenekGrubu
        ad="karar"
        etiket="Karar"
        tekli
        secili={sonSikayet ? [] : ["kaldir"]}
        secenekler={sonSikayet ? SECENEKLER : SECENEKLER.slice(0, 1)}
      />
      <UzunMetinAlani
        ad="gerekce"
        etiket="Gerekçe"
        rows={4}
        maxLength={EN_COK_ACIKLAMA}
        yardim="İlgili kişiler bu metni görür. Hangi kurala uymadığını açıkça yazın; şikâyet edenin adını yazmayın."
      />
    </IslemFormu>
  );
}
