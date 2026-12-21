import { z } from "zod";

/** Henüz kaydedilmemiş mesaj. Tarayıcı sekmesinde saklanır; sayfa yenilense de kaybolmaz. */
const gidenSemasi = z.array(z.object({ id: z.uuid(), icerik: z.string().min(1) })).catch([]);

export type SakliGiden = z.infer<typeof gidenSemasi>[number];

/** `sessionStorage` ya da testte aynı işi yapan nesne. */
type Depo = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const anahtar = (kullaniciId: string, sohbetId: string) => `giden:${kullaniciId}:${sohbetId}`;

/** Kapalı depolama (gizli pencere, dolu kota) yazışmayı durdurmaz. */
function dene<T>(is: () => T, yedek: T): T {
  try {
    return is();
  } catch {
    return yedek;
  }
}

/** Bir sohbetin gönderilmeyi bekleyen mesajları. */
export function gidenKutusu(depo: () => Depo, kullaniciId: string, sohbetId: string) {
  const ad = anahtar(kullaniciId, sohbetId);
  const oku = (): SakliGiden[] =>
    dene(() => gidenSemasi.parse(JSON.parse(depo().getItem(ad) ?? "[]")), []);
  const yaz = (liste: SakliGiden[]) =>
    dene(
      () => (liste.length > 0 ? depo().setItem(ad, JSON.stringify(liste)) : depo().removeItem(ad)),
      undefined,
    );
  return {
    oku,
    ekle: ({ id, icerik }: SakliGiden) =>
      yaz([...oku().filter((giden) => giden.id !== id), { id, icerik }]),
    sil: (id: string) => yaz(oku().filter((giden) => giden.id !== id)),
  };
}
