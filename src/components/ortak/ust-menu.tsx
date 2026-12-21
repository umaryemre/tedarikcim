import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { BildirimZili } from "@/components/bildirim/bildirim-zili";
import { okunmamisBildirimSayisi } from "@/lib/bildirim/sorgular";
import { cikisYap } from "@/lib/kimlik/islemler";
import { oturumOku, type Oturum } from "@/lib/yetki/oturum";
import { menuOgeleri, type MenuOgesi } from "@/lib/yetki/yollar";
import { Button } from "@/components/ui/button";
import { MenuBaglantisi } from "./menu-baglantisi";

/*
 * Üst alan iki satırdır ve oturum okunmadan önce de aynı yüksekliktedir: menü gelince
 * sayfa aşağı kaymaz. Bu yüzden menü alt satıra kırılmaz, sığmazsa yana kaydırılır.
 */

const menuOturumu = cache(async (): Promise<Oturum | null> => {
  try {
    return await oturumOku();
  } catch (hata) {
    unstable_rethrow(hata);
    // Oturum okunamazsa sayfa yine açılır; korunan sayfa kendi hata halini gösterir.
    console.error("[ust-menu] oturum okunamadı");
    return null;
  }
});

const OTURUMSUZ_MENU: readonly MenuOgesi[] = [
  { ad: "Akış", yol: "/akis" },
  { ad: "Stok", yol: "/stok" },
];

/** Logonun yanı: bildirimler ve çıkış ya da giriş ve kayıt. Suspense içinde kullanılır. */
export async function HesapMenusu() {
  const oturum = await menuOturumu();
  if (!oturum) {
    return (
      <nav aria-label="Hesap" className="flex">
        <MenuBaglantisi yol="/giris" ad="Giriş yap" />
        <MenuBaglantisi yol="/kayit" ad="Kayıt ol" />
      </nav>
    );
  }
  // Sayaç okunamazsa menü yine açılır; canlı bağlantı kurulunca düzelir.
  const okunmamis = (await okunmamisBildirimSayisi(oturum.kullaniciId)) ?? 0;
  return (
    <div className="flex items-center">
      <nav aria-label="Hesap">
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

/** Role göre ana menü, tek satır. Suspense içinde kullanılır. */
export async function UstMenu() {
  const oturum = await menuOturumu();
  const ogeler = oturum ? menuOgeleri(oturum.roller) : OTURUMSUZ_MENU;
  return (
    <nav aria-label="Ana menü" className="-mx-3 flex">
      {ogeler.map((oge) => (
        <MenuBaglantisi key={oge.yol} {...oge} />
      ))}
    </nav>
  );
}
