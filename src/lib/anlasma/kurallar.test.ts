import { describe, expect, it } from "vitest";
import { ANLASMA_DURUMU_ETIKETI } from "@/lib/etiketler";
import {
  adimlar,
  durulanDurum,
  eylemDurumu,
  EYLEMLER,
  GECISLER,
  gerekceGerekli,
  kaporaSonucu,
  siradakiTaraf,
  yapilabilirler,
  type AnlasmaDurumu,
  type Eylem,
  type Taraf,
} from "./kurallar";

const DURUMLAR = Object.keys(ANLASMA_DURUMU_ETIKETI) as AnlasmaDurumu[];

/** Beklenen eylemler elle yazılır, tablodan üretilmez. */
const BEKLENEN: Record<AnlasmaDurumu, (numune: boolean, kapora: boolean) => Record<Taraf, Eylem[]>> = {
  anlasildi: (_, kapora) => ({
    alici: ["kapora_gonder", "iptal", ...(kapora ? (["itiraz"] as const) : [])],
    saglayici: kapora ? ["itiraz"] : ["iptal"],
  }),
  kapora_gonderildi: () => ({
    alici: ["itiraz"],
    saglayici: ["kapora_onayla", "kapora_ulasmadi", "itiraz"],
  }),
  kapora_onaylandi: (numune) => ({
    alici: ["itiraz"],
    saglayici: [numune ? "numune_gonder" : "uretime_basla", "itiraz"],
  }),
  numune_gonderildi: () => ({
    alici: ["numune_onayla", "numune_duzelt", "itiraz"],
    saglayici: ["itiraz"],
  }),
  numune_onaylandi: () => ({ alici: ["itiraz"], saglayici: ["uretime_basla", "itiraz"] }),
  uretimde: () => ({ alici: ["itiraz"], saglayici: ["teslim_et", "itiraz"] }),
  teslim_edildi: () => ({ alici: ["tamamla", "itiraz"], saglayici: ["itiraz"] }),
  tamamlandi: () => ({ alici: [], saglayici: [] }),
  iptal: () => ({ alici: [], saglayici: [] }),
  itirazda: () => ({ alici: [], saglayici: [] }),
};

const BAGLAMLAR = DURUMLAR.flatMap((durum) =>
  [true, false].flatMap((numune) =>
    [true, false].flatMap((kaporaBildirildi) =>
      (["alici", "saglayici"] as const).map((taraf) => ({ durum, numune, kaporaBildirildi, taraf })),
    ),
  ),
);

describe("geçiş tablosu", () => {
  it.each(BAGLAMLAR)(
    "$durum, $taraf (numune: $numune, kapora: $kaporaBildirildi): yalnızca izinli eylemler",
    ({ taraf, ...baglam }) => {
      const izinli = BEKLENEN[baglam.durum](baglam.numune, baglam.kaporaBildirildi)[taraf];
      const sonuc = yapilabilirler(baglam, taraf);
      // Her eylem tek tek: izinli olan var, izinsiz olan yok.
      for (const eylem of EYLEMLER) {
        expect(sonuc.includes(eylem), eylem).toBe(izinli.includes(eylem));
      }
      expect(sonuc).toHaveLength(izinli.length);
    },
  );

  it("biten ve duran siparişten çıkış yoktur", () => {
    for (const durum of ["tamamlandi", "iptal", "itirazda"] as const) {
      expect(GECISLER.filter(({ onceki }) => onceki === durum)).toEqual([]);
      expect(siradakiTaraf({ durum, numune: true })).toBeNull();
    }
  });

  it("her eylem tek duruma varır ve gerekçe kuralı eylem başına aynıdır", () => {
    for (const eylem of EYLEMLER) {
      const satirlar = GECISLER.filter((gecis) => gecis.eylem === eylem);
      expect(new Set(satirlar.map(({ yeni }) => yeni))).toEqual(new Set([eylemDurumu(eylem)]));
      expect(new Set(satirlar.map(({ gerekce }) => Boolean(gerekce))).size).toBe(1);
    }
    expect(EYLEMLER.filter(gerekceGerekli)).toEqual([
      "kapora_ulasmadi",
      "numune_duzelt",
      "iptal",
      "itiraz",
    ]);
  });

  it("sıra her adımda doğru taraftadır", () => {
    const sira = (durum: AnlasmaDurumu) => siradakiTaraf({ durum, numune: true });
    expect(DURUMLAR.filter((durum) => sira(durum) === "alici")).toEqual([
      "anlasildi",
      "numune_gonderildi",
      "teslim_edildi",
    ]);
    expect(DURUMLAR.filter((durum) => sira(durum) === "saglayici")).toEqual([
      "kapora_gonderildi",
      "kapora_onaylandi",
      "numune_onaylandi",
      "uretimde",
    ]);
  });
});

describe("adım çubuğu", () => {
  const haller = (secenek: Parameters<typeof adimlar>[0]) => adimlar(secenek).map(({ hal }) => hal);

  it("numune yoksa numune adımları çıkmaz", () => {
    expect(adimlar({ durum: "anlasildi", numune: true })).toHaveLength(8);
    const numunesiz = adimlar({ durum: "kapora_onaylandi", numune: false });
    expect(numunesiz.map(({ durum }) => durum)).toEqual([
      "anlasildi",
      "kapora_gonderildi",
      "kapora_onaylandi",
      "uretimde",
      "teslim_edildi",
      "tamamlandi",
    ]);
    expect(numunesiz[3].hal).toBe("simdi");
  });

  it("varılan durum tamam, bir sonraki şimdi, kalanlar sonradır", () => {
    expect(haller({ durum: "kapora_gonderildi", numune: false })).toEqual([
      "tamam",
      "tamam",
      "simdi",
      "sonra",
      "sonra",
      "sonra",
    ]);
    expect(new Set(haller({ durum: "tamamlandi", numune: true }))).toEqual(new Set(["tamam"]));
  });

  it("itiraz ve iptalde durduğu adım işaretlenir", () => {
    expect(haller({ durum: "itirazda", numune: false, durulan: "uretimde" })).toEqual([
      "tamam",
      "tamam",
      "tamam",
      "tamam",
      "durdu",
      "sonra",
    ]);
    expect(haller({ durum: "iptal", numune: false, durulan: "anlasildi" })[1]).toBe("durdu");
  });
});

it("durulan adım itiraz kararından sonra da bulunur", () => {
  const itiraz = { onceki_durum: "uretimde", yeni_durum: "itirazda" } as const;
  const once = { onceki_durum: "kapora_onaylandi", yeni_durum: "uretimde" } as const;
  expect(durulanDurum([itiraz, once])).toBe("uretimde");
  expect(durulanDurum([{ onceki_durum: "itirazda", yeni_durum: "iptal" }, itiraz, once])).toBe("uretimde");
  expect(durulanDurum([{ onceki_durum: "anlasildi", yeni_durum: "iptal" }])).toBe("anlasildi");
  expect(durulanDurum([once])).toBeNull();
});

it("kapora kaydının sonucu", () => {
  expect(kaporaSonucu({ onaylandi: false, ulasmadi_zamani: null })).toBe("bekliyor");
  expect(kaporaSonucu({ onaylandi: true, ulasmadi_zamani: null })).toBe("onaylandi");
  expect(kaporaSonucu({ onaylandi: false, ulasmadi_zamani: "2026-12-21T10:00:00Z" })).toBe("ulasmadi");
});
