import type { ListedekiMesaj } from "./liste";

/** Tek mesajın üst sınırı; veritabanındaki kısıtla aynıdır. */
export const EN_COK_MESAJ = 2000;

/** Doğrudan sohbette karşı taraf yanıtlayana kadar yazılabilecek mesaj; veritabanıyla aynıdır. */
export const EN_COK_YANITSIZ = 5;

/** Aynı anda yazılan mesajlarda sıra kimlikle belirlenir; veritabanıyla aynı düzen. */
function sirala(a: ListedekiMesaj, b: ListedekiMesaj): number {
  return Date.parse(a.olusturulma) - Date.parse(b.olusturulma) || (a.id < b.id ? -1 : 1);
}

/**
 * Ekrandaki mesajlara yeni gelenleri ekler, eskiden yeniye sıralar. Aynı mesaj hem
 * gönderim yanıtından hem canlı kanaldan gelebilir; bir kez gösterilir.
 */
export function mesajlariBirlestir(
  mevcut: readonly ListedekiMesaj[],
  gelen: readonly ListedekiMesaj[],
): ListedekiMesaj[] {
  const hepsi = new Map(mevcut.map((mesaj) => [mesaj.id, mesaj]));
  for (const mesaj of gelen) hepsi.set(mesaj.id, mesaj);
  return [...hepsi.values()].sort(sirala);
}

export type MesajSayfasi = { mesajlar: ListedekiMesaj[]; sonraki: string | null };

/**
 * Canlı kanaldan gelen mesaj. Ekrandaki en eski mesajdan da eskiyse eklenmez:
 * arada boşluk kalırdı; "Daha eski mesajlar" ile sırasıyla gelir.
 */
export function canliMesajEkle(mevcut: MesajSayfasi, mesaj: ListedekiMesaj): MesajSayfasi {
  const enEski = mevcut.mesajlar.at(0);
  if (mevcut.sonraki !== null && enEski && sirala(mesaj, enEski) < 0) return mevcut;
  return { ...mevcut, mesajlar: mesajlariBirlestir(mevcut.mesajlar, [mesaj]) };
}

/**
 * Bağlantı yeniden kurulunca en yeni sayfa baştan okunur. Kopukken bir sayfadan
 * çok mesaj geldiyse arada boşluk kalmasın diye ekrandakiler bırakılır; eskiler
 * "Daha eski mesajlar" ile yeniden yüklenir.
 */
export function sayfayiTazele(mevcut: MesajSayfasi, yeni: MesajSayfasi): MesajSayfasi {
  const bilinen = new Set(mevcut.mesajlar.map(({ id }) => id));
  const bosluk =
    yeni.sonraki !== null && bilinen.size > 0 && !yeni.mesajlar.some(({ id }) => bilinen.has(id));
  if (bosluk) return yeni;
  return {
    mesajlar: mesajlariBirlestir(mevcut.mesajlar, yeni.mesajlar),
    sonraki: bilinen.size > 0 ? mevcut.sonraki : yeni.sonraki,
  };
}
