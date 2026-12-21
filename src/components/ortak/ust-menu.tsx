import { unstable_rethrow } from "next/navigation";
import { BildirimZili } from "@/components/bildirim/bildirim-zili";
import { okunmamisBildirimSayisi } from "@/lib/bildirim/sorgular";
import { cikisYap } from "@/lib/kimlik/islemler";
import { oturumOku, type Oturum } from "@/lib/yetki/oturum";
import { menuOgeleri } from "@/lib/yetki/yollar";
import { Button } from "@/components/ui/button";
import { MenuBaglantisi } from "./menu-baglantisi";

/** Oturuma ve role göre üst menü. Suspense içinde kullanılır. */
export async function UstMenu() {
  let oturum: Oturum | null = null;
  try {
    oturum = await oturumOku();
  } catch (hata) {
    unstable_rethrow(hata);
    // Oturum okunamazsa sayfa yine açılır; korunan sayfa kendi hata halini gösterir.
    console.error("[ust-menu] oturum okunamadı");
  }

  if (!oturum) {
    return (
      <nav aria-label="Ana menü" className="flex flex-wrap">
        <MenuBaglantisi yol="/akis" ad="Akış" />
        <MenuBaglantisi yol="/stok" ad="Stok" />
        <MenuBaglantisi yol="/giris" ad="Giriş yap" />
        <MenuBaglantisi yol="/kayit" ad="Kayıt ol" />
      </nav>
    );
  }
  // Sayaç okunamazsa menü yine açılır; canlı bağlantı kurulunca düzelir.
  const okunmamis = (await okunmamisBildirimSayisi(oturum.kullaniciId)) ?? 0;
  return (
    <div className="flex flex-wrap items-center">
      <nav aria-label="Ana menü" className="flex flex-wrap">
        {menuOgeleri(oturum.roller).map((oge) => (
          <MenuBaglantisi key={oge.yol} {...oge} />
        ))}
        <BildirimZili key={oturum.kullaniciId} kullaniciId={oturum.kullaniciId} ilkSayi={okunmamis} />
      </nav>
      <form action={cikisYap}>
        <Button type="submit" variant="ghost" className="px-3">
          Çıkış yap
        </Button>
      </form>
    </div>
  );
}
