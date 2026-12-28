import Link from "next/link";
import { Button } from "@/components/ui/button";
import { firmaTalepTurleri } from "@/lib/firma/sorgular";
import type { FirmaProfili } from "@/lib/puan/sorgular";
import { oturumOku, rolVarMi } from "@/lib/yetki/oturum";
import { MesajGonderDugmesi } from "./firma-dugmeleri";

/** Firma sayfasındaki "Teklif iste" ve "Mesaj gönder". Kendi firmasında ve askıda çizilmez. */
export async function FirmaIletisim({ firma }: { firma: FirmaProfili }) {
  const oturum = await oturumOku();
  if (!oturum) {
    return (
      <div className="flex flex-col gap-2">
        <Button asChild className="w-full sm:w-fit">
          <Link href={`/giris?donus=${encodeURIComponent(`/firma/${firma.id}`)}`}>
            Teklif istemek için giriş yapın
          </Link>
        </Button>
        <p className="text-sm text-muted-foreground">Mesaj göndermek için de hesabınıza girin.</p>
      </div>
    );
  }
  if (oturum.kullaniciId === firma.sahip_id || oturum.aski) return null;
  if (!rolVarMi(oturum, "alici", "uretici", "toptanci")) return null;

  if ((await firmaTalepTurleri(firma.id)).length === 0) {
    return (
      <p className="text-muted-foreground">Bu firma şu anda teklif isteği ve mesaj almıyor.</p>
    );
  }
  const alici = rolVarMi(oturum, "alici");
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        {alici && (
          <Button asChild className="w-full sm:w-fit">
            <Link href={`/firma/${firma.id}/teklif-iste`}>Teklif iste</Link>
          </Button>
        )}
        <MesajGonderDugmesi firmaId={firma.id} />
      </div>
      {!alici && (
        <p className="text-sm text-muted-foreground">
          Teklif istemek için{" "}
          <Link
            href="/profil"
            className="rounded-md font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            profilinizden
          </Link>{" "}
          hesap türünüze “alıcı” ekleyin.
        </p>
      )}
    </div>
  );
}
