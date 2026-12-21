import type { Database } from "@/lib/supabase/veritabani";

export type AnlasmaDurumu = Database["public"]["Enums"]["anlasma_durumu"];
export type Taraf = "alici" | "saglayici";

export const EN_AZ_GEREKCE = 10;
export const EN_COK_ACIKLAMA = 1000;

export const EYLEMLER = [
  "kapora_gonder",
  "kapora_onayla",
  "kapora_ulasmadi",
  "numune_gonder",
  "numune_onayla",
  "numune_duzelt",
  "uretime_basla",
  "teslim_et",
  "tamamla",
  "iptal",
  "itiraz",
] as const;
export type Eylem = (typeof EYLEMLER)[number];

export type Gecis = {
  eylem: Eylem;
  onceki: AnlasmaDurumu;
  yeni: AnlasmaDurumu;
  taraf: Taraf;
  /** Verilirse anlaşmanın numune değeri buna eşit olmalıdır. */
  numune?: boolean;
  /** Verilirse daha önce kapora bildirilmiş olup olmadığı buna eşit olmalıdır. */
  kapora?: boolean;
  /** Açıklama zorunlu mu? */
  gerekce?: boolean;
};

/** Para hareketi başladıktan sonraki durumlar: iki taraf da itiraz açabilir. */
const ITIRAZ_ACILABILIR = [
  "kapora_gonderildi",
  "kapora_onaylandi",
  "numune_gonderildi",
  "numune_onaylandi",
  "uretimde",
  "teslim_edildi",
] as const satisfies readonly AnlasmaDurumu[];

/**
 * Geçiş tablosu: hangi adımı hangi durumda kimin yapabileceği. Ekran bunu okur;
 * asıl denetim veritabanındaki `anlasma_gecisleri()` tablosundadır. İkisinin aynı
 * olduğunu `tests/yetki/siparis.test.ts` satır satır doğrular.
 */
export const GECISLER: readonly Gecis[] = [
  { eylem: "kapora_gonder", onceki: "anlasildi", yeni: "kapora_gonderildi", taraf: "alici" },
  { eylem: "kapora_onayla", onceki: "kapora_gonderildi", yeni: "kapora_onaylandi", taraf: "saglayici" },
  { eylem: "kapora_ulasmadi", onceki: "kapora_gonderildi", yeni: "anlasildi", taraf: "saglayici", gerekce: true },
  { eylem: "numune_gonder", onceki: "kapora_onaylandi", yeni: "numune_gonderildi", taraf: "saglayici", numune: true },
  { eylem: "uretime_basla", onceki: "kapora_onaylandi", yeni: "uretimde", taraf: "saglayici", numune: false },
  { eylem: "numune_onayla", onceki: "numune_gonderildi", yeni: "numune_onaylandi", taraf: "alici" },
  { eylem: "numune_duzelt", onceki: "numune_gonderildi", yeni: "kapora_onaylandi", taraf: "alici", gerekce: true },
  { eylem: "uretime_basla", onceki: "numune_onaylandi", yeni: "uretimde", taraf: "saglayici" },
  { eylem: "teslim_et", onceki: "uretimde", yeni: "teslim_edildi", taraf: "saglayici" },
  { eylem: "tamamla", onceki: "teslim_edildi", yeni: "tamamlandi", taraf: "alici" },
  // Para gönderilmeden iptal. Alıcı kapora bildirdiyse firma tek başına iptal edemez.
  { eylem: "iptal", onceki: "anlasildi", yeni: "iptal", taraf: "alici", gerekce: true },
  { eylem: "iptal", onceki: "anlasildi", yeni: "iptal", taraf: "saglayici", kapora: false, gerekce: true },
  // "Ulaşmadı" bildirilince durum başa döner; kapora bildirilmişse itiraz yine açılabilir.
  { eylem: "itiraz", onceki: "anlasildi", yeni: "itirazda", taraf: "alici", kapora: true, gerekce: true },
  { eylem: "itiraz", onceki: "anlasildi", yeni: "itirazda", taraf: "saglayici", kapora: true, gerekce: true },
  ...ITIRAZ_ACILABILIR.flatMap((onceki) =>
    (["alici", "saglayici"] as const).map(
      (taraf): Gecis => ({ eylem: "itiraz", onceki, yeni: "itirazda", taraf, gerekce: true }),
    ),
  ),
];

export type GecisBaglami = {
  durum: AnlasmaDurumu;
  numune: boolean;
  /** Alıcı bu anlaşmada en az bir kez kapora gönderdiğini bildirdi mi? */
  kaporaBildirildi: boolean;
};

/** Tarafın şu anda yapabileceği eylemler, tablodaki sırayla. */
export function yapilabilirler(
  { durum, numune, kaporaBildirildi }: GecisBaglami,
  taraf: Taraf,
): Eylem[] {
  return GECISLER.filter(
    (gecis) =>
      gecis.onceki === durum &&
      gecis.taraf === taraf &&
      (gecis.numune === undefined || gecis.numune === numune) &&
      (gecis.kapora === undefined || gecis.kapora === kaporaBildirildi),
  ).map(({ eylem }) => eylem);
}

/** Eylemin açıklaması zorunlu mu? */
export function gerekceGerekli(eylem: Eylem): boolean {
  return GECISLER.some((gecis) => gecis.eylem === eylem && gecis.gerekce);
}

/** Eylemin vardığı durum; her eylem tek duruma varır. */
export function eylemDurumu(eylem: Eylem): AnlasmaDurumu {
  return GECISLER.find((gecis) => gecis.eylem === eylem)!.yeni;
}

/** Siparişi durduran işlemler; ana adımlardan ayrı gösterilir. */
export const YAN_EYLEMLER: readonly Eylem[] = ["iptal", "itiraz"];

/** Sıradaki adımı yapacak taraf; iptal ve itiraz sıraya girmez. Biten siparişte null. */
export function siradakiTaraf(baglam: Pick<GecisBaglami, "durum" | "numune">): Taraf | null {
  const ana = GECISLER.find(
    ({ eylem, onceki, numune }) =>
      onceki === baglam.durum &&
      !YAN_EYLEMLER.includes(eylem) &&
      (numune === undefined || numune === baglam.numune),
  );
  return ana?.taraf ?? null;
}

// ---------------------------------------------------------------------------
// Adım çubuğu
// ---------------------------------------------------------------------------

const ANA_YOL = [
  "anlasildi",
  "kapora_gonderildi",
  "kapora_onaylandi",
  "numune_gonderildi",
  "numune_onaylandi",
  "uretimde",
  "teslim_edildi",
  "tamamlandi",
] as const satisfies readonly AnlasmaDurumu[];
export type AnaDurum = (typeof ANA_YOL)[number];

export type AdimHali = "tamam" | "simdi" | "sonra" | "durdu";
export type Adim = { durum: AnaDurum; hal: AdimHali };

/**
 * İptal ya da itirazdan önce varılmış son adım; olaylar yeniden eskiye verilir.
 * İtiraz kararıyla gelen iptalde, itirazın açıldığı adım döner.
 */
export function durulanDurum(
  olaylar: readonly { onceki_durum: AnlasmaDurumu | null; yeni_durum: AnlasmaDurumu }[],
): AnlasmaDurumu | null {
  const duran = olaylar.find(
    ({ onceki_durum, yeni_durum }) =>
      (yeni_durum === "iptal" || yeni_durum === "itirazda") && onceki_durum !== "itirazda",
  );
  return duran?.onceki_durum ?? null;
}

/**
 * Siparişin adımları. Bir duruma varılınca o adım tamamdır; ondan sonraki, "şimdi"
 * yapılacak adımdır. İptal ve itirazda `durulan`, siparişin durduğu son durumdur.
 */
export function adimlar({
  durum,
  numune,
  durulan,
}: {
  durum: AnlasmaDurumu;
  numune: boolean;
  durulan?: AnlasmaDurumu | null;
}): Adim[] {
  const yol = ANA_YOL.filter(
    (adim) => numune || (adim !== "numune_gonderildi" && adim !== "numune_onaylandi"),
  );
  const durdu = durum === "iptal" || durum === "itirazda";
  const varilan = Math.max(
    0,
    yol.findIndex((adim) => adim === (durdu ? durulan : durum)),
  );
  return yol.map((adim, sira) => ({
    durum: adim,
    hal: sira <= varilan ? "tamam" : sira > varilan + 1 ? "sonra" : durdu ? "durdu" : "simdi",
  }));
}

// ---------------------------------------------------------------------------
// Kapora kaydı
// ---------------------------------------------------------------------------

export type KaporaSonucu = "bekliyor" | "onaylandi" | "ulasmadi";

export function kaporaSonucu(kayit: {
  onaylandi: boolean;
  ulasmadi_zamani: string | null;
}): KaporaSonucu {
  if (kayit.onaylandi) return "onaylandi";
  return kayit.ulasmadi_zamani ? "ulasmadi" : "bekliyor";
}
