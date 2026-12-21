import { test as temel, expect, type BrowserContext, type Page } from "@playwright/test";
import { girisYap, hesapAc, hesaplariSil, type Hesap, type Rol } from "./yardimci";

type HesapSecenegi = Parameters<typeof hesapAc>[1];

type Duzenek = {
  /** Örnek hesap açar; test bitince hesap ve bağlı kayıtları silinir. */
  hesap: (roller: Rol[], secenek?: HesapSecenegi) => Promise<Hesap>;
  /** Hesapla oturum açmış, ayrı çerezli yeni bir sekme. */
  oturum: (hesap: Hesap, donus?: string) => Promise<Page>;
  /** Beklenen konsol hatalarının kalıpları (ör. bilerek kesilen bağlantı). */
  beklenenHatalar: RegExp[];
  konsolDenetimi: void;
};

const hatalar = new WeakMap<BrowserContext, string[]>();

const ONBELLEK_ISKASI = "on-yukleme-iskasi";

/**
 * Bağlamdaki bütün sekmelerin konsol hatalarını, yakalanmamış istisnalarını ve
 * başarısız isteklerini toplar.
 *
 * Tek istisna: Next.js parça önbelleği (Partial Prefetching), önbellekte bulunmayan
 * ön yükleme parçasına bilerek 404 döner ve istemci olağan isteğe geçer (kullanıcıya
 * etkisi yoktur). Tarayıcı bunu "Failed to load resource … 404" diye yazar. Yalnızca
 * `next-router-segment-prefetch` başlıklı isteğin 404'ü, eşleşen tek konsol satırıyla
 * birlikte ayrılır; başka her 404 hata sayılır.
 */
function dinle(baglam: BrowserContext): void {
  const liste: string[] = [];
  hatalar.set(baglam, liste);
  baglam.on("console", (ileti) => {
    if (ileti.type() === "error") liste.push(`${ileti.page()?.url()} → ${ileti.text()}`);
  });
  baglam.on("weberror", (hata) => liste.push(`istisna → ${hata.error().message}`));
  baglam.on("response", async (yanit) => {
    if (yanit.status() < 400) return;
    const istek = yanit.request();
    const basliklar = await istek.allHeaders().catch(() => ({}) as Record<string, string>);
    if (yanit.status() === 404 && (basliklar["next-router-segment-prefetch"] || basliklar["next-router-prefetch"])) {
      liste.push(ONBELLEK_ISKASI);
      return;
    }
    const ozet = Object.entries(basliklar)
      .filter(([ad]) => ad.startsWith("next-router") || ad === "rsc")
      .map(([ad, deger]) => `${ad}=${deger.slice(0, 40)}`)
      .join(" ");
    liste.push(`istek ${yanit.status()} → ${istek.method()} ${yanit.url()} [${ozet}]`);
  });
}

/** Ön yükleme ıskalarını ve her birine karşılık gelen tek 404 konsol satırını çıkarır. */
function ayikla(liste: string[]): string[] {
  let iska = liste.filter((satir) => satir === ONBELLEK_ISKASI).length;
  return liste.filter((satir) => {
    if (satir === ONBELLEK_ISKASI) return false;
    if (iska > 0 && satir.endsWith("Failed to load resource: the server responded with a status of 404 (Not Found)")) {
      iska--;
      return false;
    }
    return true;
  });
}

export const test = temel.extend<Duzenek>({
  beklenenHatalar: [[], { option: true }],

  hesap: async ({}, kullan) => {
    const acilanlar: string[] = [];
    await kullan(async (roller, secenek) => {
      const hesap = await hesapAc(roller, secenek);
      acilanlar.push(hesap.id);
      return hesap;
    });
    await hesaplariSil(acilanlar);
  },

  context: async ({ context }, kullan) => {
    dinle(context);
    await kullan(context);
  },

  oturum: async ({ browser, contextOptions, baseURL }, kullan) => {
    const baglamlar: BrowserContext[] = [];
    await kullan(async (hesap, donus) => {
      const baglam = await browser.newContext({ ...contextOptions, baseURL });
      dinle(baglam);
      baglamlar.push(baglam);
      const sayfa = await baglam.newPage();
      await girisYap(sayfa, hesap.email, donus);
      return sayfa;
    });
    for (const baglam of baglamlar) {
      const liste = hatalar.get(baglam) ?? [];
      await baglam.close();
      hatalar.set(baglam, liste);
    }
    // Ek bağlamların hataları ana denetime eklenir.
    ekHatalar.push(...baglamlar.flatMap((baglam) => ayikla(hatalar.get(baglam) ?? [])));
  },

  konsolDenetimi: [
    async ({ context, beklenenHatalar }, kullan) => {
      ekHatalar.length = 0;
      await kullan();
      const hepsi = [...ayikla(hatalar.get(context) ?? []), ...ekHatalar].filter(
        (satir) => !beklenenHatalar.some((kalip) => kalip.test(satir)),
      );
      expect(hepsi, "Tarayıcı konsolunda hata olmamalı").toEqual([]);
    },
    { auto: true },
  ],
});

const ekHatalar: string[] = [];

export { expect };
