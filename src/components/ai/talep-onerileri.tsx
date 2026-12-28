import { unstable_rethrow } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Bolum } from "@/components/ortak/bolum";
import { talepOnerileri, type KapsamOnerisi } from "@/lib/ai/eslestirme";
import { hatayiYaz } from "@/lib/form/sonuc";
import type { GonderiAyrintisi } from "@/lib/gonderi/sorgular";
import { FirmaOnerileri } from "./firma-onerileri";

type Gonderi = Pick<GonderiAyrintisi, "id" | "tur" | "parcalar">;

/**
 * İlan sahibine talebin her parçası için uygun firmalar. Öneriler okunamazsa ilan
 * sayfası yine açılır.
 */
export async function TalepOnerileri({ gonderi }: { gonderi: Gonderi }) {
  let kapsamlar: KapsamOnerisi[] | null = null;
  try {
    kapsamlar = await talepOnerileri(gonderi.id);
  } catch (hata) {
    unstable_rethrow(hata);
    hatayiYaz("talep-onerileri", hata);
  }
  const toptan = gonderi.tur === "toptan_alim";
  const parcali = gonderi.parcalar.length > 0;

  return (
    <Bolum baslik={toptan ? "Toptancı önerileri" : "Üretici önerileri"}>
      <p className="text-muted-foreground">
        {parcali
          ? "Her parça için tanıtımı uyan firmalar. "
          : "Talebinize tanıtımı ya da kataloğu uyan firmalar. "}
        Öneriler otomatik çıkar; anlaşmadan önce firmayı kendiniz değerlendirin.
      </p>
      {kapsamlar === null ? (
        <p role="alert">Öneriler şu anda yüklenemedi. Sayfayı yenileyip yeniden deneyin.</p>
      ) : !parcali ? (
        kapsamlar.map((kapsam) => <Kapsam key="tamami" kapsam={kapsam} ad="Bu talebe" baslikEtiketi="h3" />)
      ) : (
        <div className="flex flex-col divide-y">
          {gonderi.parcalar.map((parca, sira) => {
            const kapsam = kapsamlar.find(({ parcaId }) => parcaId === parca.id);
            const sayi = kapsam?.firmalar.length ?? 0;
            return (
              <details key={parca.id} open={sira === 0} className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  <h3 className="min-w-0 font-semibold wrap-anywhere">{parca.ad}</h3>
                  <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
                    {sayi > 0 ? `${sayi} firma` : "Firma yok"}
                    <ChevronDown aria-hidden className="size-5 group-open:rotate-180" />
                  </span>
                </summary>
                <div className="pb-4">
                  <Kapsam kapsam={kapsam} ad={`“${parca.ad}” parçasına`} />
                </div>
              </details>
            );
          })}
        </div>
      )}
    </Bolum>
  );
}

function Kapsam({
  kapsam,
  ad,
  baslikEtiketi = "h4",
}: {
  kapsam?: KapsamOnerisi;
  ad: string;
  /** Kapsamın kendi başlığı yoksa firma adları bir üst sıradan başlar. */
  baslikEtiketi?: "h3" | "h4";
}) {
  const { hazir = false, acik = true, firmalar = [] } = kapsam ?? {};
  return (
    <div className="flex flex-col gap-4">
      {!hazir && (
        <p className="text-muted-foreground">
          {acik
            ? "Benzerlik henüz hesaplanmadı; şimdilik yalnızca sözcükleri eşleşen firmalara bakıldı. Biraz sonra sayfayı yenileyin."
            : "Yalnızca talebinizdeki sözcükleri kullanan firmalara bakıldı."}
        </p>
      )}
      {firmalar.length > 0 ? (
        <FirmaOnerileri firmalar={firmalar} baslikEtiketi={baslikEtiketi} />
      ) : (
        hazir && (
          <p className="wrap-anywhere">
            {ad} uygun firma sistemde bulunamadı. İlanınız yayında; yeni firmalar katıldıkça öneriler
            güncellenir.
          </p>
        )
      )}
    </div>
  );
}
