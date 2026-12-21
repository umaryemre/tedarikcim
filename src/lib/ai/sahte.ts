import type { Saglayici } from "./saglayici";

const MALZEMELER = ["paslanmaz çelik", "çelik", "alüminyum", "ahşap", "pamuk", "deri", "plastik", "mdf"];

function talep(metin: string) {
  const bul = (kalip: RegExp) => kalip.exec(metin);
  const adet = bul(/(\d[\d.]*)\s*adet/i);
  const olcu = bul(/\d+\s*x\s*\d+(?:\s*x\s*\d+)?(?:\s*(?:cm|mm|m)\b)?/i)?.[0] ?? null;
  const malzeme = MALZEMELER.find((ad) => metin.toLocaleLowerCase("tr").includes(ad)) ?? null;
  return {
    urun: metin.split(/[.,\n]/)[0].trim().slice(0, 100) || null,
    olcu,
    malzeme,
    adet: adet ? Number(adet[1].replaceAll(".", "")) : null,
    adet_alintisi: adet?.[0] ?? null,
    teslim_tarihi: null,
    teslim_alintisi: null,
    sorular: [
      ...(olcu ? [] : ["Ürünün ölçüleri nedir?"]),
      ...(malzeme ? [] : ["Hangi malzemeden üretilsin?"]),
      ...(adet ? [] : ["Kaç adet istiyorsunuz?"]),
      "Hangi tarihe kadar teslim edilsin?",
    ],
  };
}

function parcalar(metin: string) {
  const parca = (ad: string, malzeme: string, uretim_yontemi: string, urun_basina_adet = 1) => ({
    ad, malzeme, uretim_yontemi, urun_basina_adet,
  });
  return {
    parcalar: /masa/i.test(metin)
      ? [
          parca("İskelet", "Çelik profil", "Lazer kesim ve kaynak"),
          parca("Tabla", "MDF", "CNC kesim ve kenar bantlama"),
          parca("Elektronik kontrol ve motor", "Motor, sürücü kartı ve kumanda", "Elektronik montaj"),
          parca("Ayak pabucu", "Plastik", "Enjeksiyon kalıplama", 4),
        ]
      : [
          parca("Ana gövde", "Ürünün ana malzemesi", "Kesim ve montaj"),
          parca("Ambalaj", "Oluklu mukavva", "Kesim ve baskı"),
        ],
  };
}

/**
 * Anahtarsız geliştirme ve testler için sahte sağlayıcı: internete çıkmaz, basit
 * kurallarla aynı biçimde yanıt üretir ve parça parça akıtır. Yayında açılmaz.
 */
export function sahteSaglayici(bekleme = 60): Saglayici {
  return async ({ sistem, mesaj, sinyal, metinGeldi, kullanim }) => {
    const metin = /<(\w+)>\n([\s\S]*)\n<\/\1>/.exec(mesaj)?.[2] ?? "";
    const yanit = JSON.stringify(sistem.includes("urun_basina_adet") ? parcalar(metin) : talep(metin));
    kullanim.girdi += Math.ceil((sistem.length + mesaj.length) / 4);
    for (let son = 0; son < yanit.length; ) {
      son = Math.min(yanit.length, son + 12);
      await new Promise((tamam) => setTimeout(tamam, bekleme));
      sinyal.throwIfAborted();
      kullanim.cikti += 3;
      metinGeldi(yanit.slice(0, son));
    }
    return { metin: yanit, reddedildi: false };
  };
}
