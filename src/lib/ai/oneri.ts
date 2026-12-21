import "server-only";
import { after } from "next/server";
import { hatayiYaz, OTURUM_YOK } from "@/lib/form/sonuc";
import { hizSiniri } from "@/lib/yetki/hiz-siniri";
import { islemOturumu, rolVarMi } from "@/lib/yetki/oturum";
import { modelAdi, saglayici } from "./ayarlar";
import type { Gorev } from "./gorevler";
import { hakAl, kullanimiYaz } from "./kullanim";
import { jsonOku, yarimJsonOku } from "./metin";
import type { Kullanim, Saglayici } from "./saglayici";
import { AI_HATASI, AI_KAPALI, KOTA_DOLDU, type Olay } from "./sema";

const ZAMAN_ASIMI = 45_000;
const EN_BUYUK_ISTEK = 50_000;

const hataYaniti = (status: number, hata: string, ek: object = {}) =>
  Response.json({ hata, ...ek }, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Modelden yanıt ister ve şemayla denetler. Uymayan yanıt bir kez yeniden istenir;
 * ikincisi de uymazsa hata fırlatır.
 */
export async function uret<Istek, Cikti, Veri>(
  gorev: Gorev<Istek, Cikti, Veri>,
  istek: Istek,
  cagir: Saglayici,
  secenekler: {
    model: string;
    sinyal: AbortSignal;
    kullanim: Kullanim;
    ilerle?: (satirlar: string[]) => void;
  },
): Promise<Veri> {
  const { ilerle, ...ortak } = secenekler;
  let mesaj = gorev.mesaj(istek);
  for (let deneme = 0; deneme < 2; deneme++) {
    let onceki = "";
    const { metin, reddedildi } = await cagir({
      ...ortak,
      sistem: gorev.sistem,
      mesaj,
      sema: gorev.ciktiSemasi,
      enCokToken: gorev.enCokToken,
      metinGeldi: (yarim) => {
        const satirlar = gorev.ilerleme(yarimJsonOku(yarim), istek);
        const yeni = satirlar.join("\n");
        if (yeni === onceki) return;
        onceki = yeni;
        ilerle?.(satirlar);
      },
    });
    if (reddedildi) throw Object.assign(new Error("Model yanıt vermedi."), { code: "AI_RET" });
    const cikti = gorev.ciktiSemasi.safeParse(jsonOku(metin));
    if (cikti.success) return gorev.sonucla(cikti.data, istek);
    // Yalnızca alan yolu ve hata türü yazılır; modelin metni geri gönderilmez.
    const nedenler = cikti.error.issues.slice(0, 5).map(({ path, code }) => `${path.join(".")}: ${code}`);
    mesaj = `${gorev.mesaj(istek)}\n\nÖnceki yanıt istenen şemaya uymadı (${nedenler.join(", ")}). Şemaya uyan tek bir JSON yanıtı ver.`;
  }
  throw Object.assign(new Error("Model yanıtı şemaya uymadı."), { code: "AI_SEMA" });
}

/**
 * İsteğin JSON gövdesi; bozuksa undefined, sınırı aşarsa null. `content-length` parçalı
 * istekte bulunmaz; bu yüzden boyut okurken sayılır ve sınırda okuma bırakılır.
 */
async function govdeyiOku(request: Request): Promise<unknown> {
  if (!request.body) return undefined;
  const cozucu = new TextDecoder();
  let boyut = 0;
  let metin = "";
  const okuyucu = request.body.getReader();
  for (let { done, value } = await okuyucu.read(); !done; { done, value } = await okuyucu.read()) {
    boyut += value!.byteLength;
    if (boyut > EN_BUYUK_ISTEK) {
      await okuyucu.cancel();
      return null;
    }
    metin += cozucu.decode(value, { stream: true });
  }
  try {
    return JSON.parse(metin) ?? undefined;
  } catch {
    return undefined;
  }
}

/**
 * Yapay zekâ uçlarının ortak gövdesi: oturum, rol, girdi, hız sınırı, kota; ardından
 * yanıt satır satır akar. Veritabanına öneri yazılmaz, yalnızca kullanım kaydı tutulur.
 */
export async function oneriYaniti<Istek, Cikti, Veri>(
  gorev: Gorev<Istek, Cikti, Veri>,
  request: Request,
): Promise<Response> {
  const eylem = `ai-${gorev.islem}`;
  try {
    const oturum = await islemOturumu();
    if (!oturum) return hataYaniti(401, OTURUM_YOK);
    if (!rolVarMi(oturum, "alici")) {
      return hataYaniti(403, "Yapay zekâ önerisi yalnızca alıcı hesaplarına açıktır.");
    }
    // JSON dışındaki tür başka siteden form göndermeye izin verirdi.
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
      return hataYaniti(415, AI_HATASI);
    }
    const ham = await govdeyiOku(request);
    if (ham === null) return hataYaniti(413, "Açıklama çok uzun. Kısaltıp yeniden deneyin.");
    const girdi = gorev.istekSemasi.safeParse(ham);
    if (!girdi.success) return hataYaniti(400, girdi.error.issues[0].message);

    const cagir = saglayici();
    if (!cagir) return hataYaniti(503, AI_KAPALI);
    const bekle = await hizSiniri("ai", oturum.kullaniciId);
    if (bekle) return hataYaniti(429, bekle.hata);
    const model = modelAdi(gorev.islem);
    const kayitId = await hakAl(oturum.kullaniciId, gorev.islem, model);
    if (!kayitId) return hataYaniti(429, KOTA_DOLDU, { kotaDoldu: true });

    const iptal = new AbortController();
    const kullanim: Kullanim = { girdi: 0, onbellek: 0, cikti: 0 };
    const kodlayici = new TextEncoder();
    let bitti: Promise<void> | undefined;

    const govde = new ReadableStream<Uint8Array>({
      start(denetleyici) {
        const yaz = (olay: Olay<Veri>) => {
          if (!iptal.signal.aborted) denetleyici.enqueue(kodlayici.encode(`${JSON.stringify(olay)}\n`));
        };
        bitti = (async () => {
          try {
            const veri = await uret(gorev, girdi.data, cagir, {
              model,
              kullanim,
              sinyal: AbortSignal.any([iptal.signal, request.signal, AbortSignal.timeout(ZAMAN_ASIMI)]),
              ilerle: (satirlar) => yaz({ tur: "ilerleme", satirlar }),
            });
            const kalan = await kullanimiYaz(oturum.kullaniciId, kayitId, "tamam", kullanim);
            yaz({ tur: "sonuc", veri, kalan });
          } catch (hata) {
            const iptalEdildi = iptal.signal.aborted || request.signal.aborted;
            if (!iptalEdildi) hatayiYaz(eylem, hata);
            await kullanimiYaz(oturum.kullaniciId, kayitId, iptalEdildi ? "iptal" : "hata", kullanim);
            yaz({ tur: "hata", hata: AI_HATASI });
          }
          if (!iptal.signal.aborted) denetleyici.close();
        })().catch((hata) => {
          // Bağlantı tam bu anda kapandıysa yazılacak yer kalmamıştır.
          hatayiYaz(eylem, hata);
        });
      },
      cancel() {
        iptal.abort();
      },
    });
    // Kullanıcı vazgeçse de kullanım kaydı yazılana kadar işlev açık kalır.
    after(() => bitti);
    return new Response(govde, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (hata) {
    const sonuc = hatayiYaz(eylem, hata);
    return hataYaniti(500, sonuc.tamam ? AI_HATASI : sonuc.hata);
  }
}
