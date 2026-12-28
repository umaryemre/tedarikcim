import { unstable_rethrow } from "next/navigation";
import { Ban } from "lucide-react";
import { tarihYaz } from "@/lib/bicim";
import { oturumOku, type Oturum } from "@/lib/yetki/oturum";

/** Askıdaki hesabın her sayfasında gerekçeyi gösterir. Suspense içinde kullanılır. */
export async function AskiUyarisi() {
  let oturum: Oturum | null = null;
  try {
    oturum = await oturumOku();
  } catch (hata) {
    unstable_rethrow(hata);
    // Oturum okunamazsa sayfa kendi hata halini gösterir.
  }
  if (!oturum?.aski) return null;
  return (
    <div role="alert" className="mb-10 flex gap-2 rounded-lg border border-destructive bg-destructive-zemin p-4">
      <Ban aria-hidden className="mt-0.5 size-5 shrink-0 text-destructive" />
      <div className="flex min-w-0 flex-col gap-1">
        <p>
          <strong className="font-semibold">Hesabınız {tarihYaz(oturum.aski.zaman)} tarihinde askıya alındı.</strong>{" "}
          Kayıtlarınızı görebilirsiniz; ilan, teklif, mesaj ve sipariş işlemi yapamazsınız. İlanlarınız ve
          ürünleriniz akışta, aramada ve katalogda görünmez.
        </p>
        <p className="whitespace-pre-line wrap-anywhere">
          <strong className="font-semibold">Gerekçe:</strong> {oturum.aski.gerekce}
        </p>
      </div>
    </div>
  );
}
