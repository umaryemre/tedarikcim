import { MenuBaglantisi } from "@/components/ortak/menu-baglantisi";
import { oturumOku, rolVarMi } from "@/lib/yetki/oturum";
import { YONETIM_MENUSU } from "@/lib/yetki/yollar";

/** Yönetim bölümünün menüsü; yalnızca yöneticiye çizilir. Sayfalar yetkiyi ayrıca denetler. */
export async function YonetimMenusu() {
  const oturum = await oturumOku();
  if (!oturum || !rolVarMi(oturum, "yonetici")) return null;
  return (
    <nav aria-label="Yönetim menüsü" className="flex flex-wrap border-b pb-2">
      {YONETIM_MENUSU.map((oge) => (
        <MenuBaglantisi key={oge.yol} {...oge} tam={oge.yol === "/yonetim"} />
      ))}
    </nav>
  );
}
