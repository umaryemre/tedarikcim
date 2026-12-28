import { bekleyenSikayetimVar } from "@/lib/sikayet/sorgular";
import { SikayetFormu } from "./sikayet-formu";

/** İlan ayrıntısının altındaki şikâyet formu; açılana kadar yer kaplamaz. */
export async function SikayetBolumu({
  gonderiId,
  kullaniciId,
}: {
  gonderiId: string;
  kullaniciId: string;
}) {
  if (await bekleyenSikayetimVar(gonderiId, kullaniciId)) {
    return (
      <p className="text-muted-foreground">
        Bu ilanı şikâyet ettiniz; yöneticinin incelemesi bekleniyor. Sonucu bildirimlerinizde görürsünüz.
      </p>
    );
  }
  return (
    <details className="rounded-lg border bg-card px-4">
      <summary className="flex min-h-11 cursor-pointer items-center rounded-md text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Bu ilanı şikâyet et
      </summary>
      <div className="py-4">
        <SikayetFormu gonderiId={gonderiId} />
      </div>
    </details>
  );
}
