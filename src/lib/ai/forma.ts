import type { ParcaOnerisi, TalepOnerisi } from "./sema";

const EN_UZUN_ACIKLAMA = 5000;

/**
 * Malzeme ve ölçüyü açıklamanın sonuna satır olarak yazar. Aynı ada sahip satır
 * varsa yenilenir, öneri iki kez aktarılınca satır çoğalmaz. Sığmazsa metin değişmez.
 */
export function aciklamayaYaz(
  aciklama: string,
  { malzeme, olcu }: Pick<TalepOnerisi, "malzeme" | "olcu">,
): string {
  let sonuc = aciklama.trimEnd();
  for (const [ad, deger] of [["Malzeme", malzeme], ["Ölçü", olcu]] as const) {
    if (!deger) continue;
    const satir = `${ad}: ${deger}`;
    const eski = new RegExp(`^${ad}:.*$`, "m");
    if (eski.test(sonuc)) sonuc = sonuc.replace(eski, () => satir);
    else sonuc += `${/^(Malzeme|Ölçü):.*$/.test(sonuc.split("\n").at(-1)!) ? "\n" : "\n\n"}${satir}`;
  }
  return sonuc.length <= EN_UZUN_ACIKLAMA ? sonuc : aciklama;
}

/** Yanıtlanan soruları açıklamaya ekler; boş yanıt atlanır. */
export function yanitlariYaz(
  aciklama: string,
  yanitlar: readonly { soru: string; yanit: string }[],
): string {
  const satirlar = yanitlar
    .filter(({ yanit }) => yanit.trim())
    .map(({ soru, yanit }) => `${soru} ${yanit.trim()}`);
  return satirlar.length ? `${aciklama.trimEnd()}\n\n${satirlar.join("\n")}` : aciklama;
}

/** Malzeme ve üretim yöntemi, parçanın açıklama alanında saklanır. */
export function parcaAciklamasi({
  malzeme,
  uretim_yontemi,
}: ParcaOnerisi["parcalar"][number]): string {
  return [malzeme && `Malzeme: ${malzeme}`, uretim_yontemi && `Üretim yöntemi: ${uretim_yontemi}`]
    .filter(Boolean)
    .join("\n");
}
