import { ANLASMA_DURUMU_ETIKETI } from "@/lib/etiketler";
import type { Database } from "@/lib/supabase/veritabani";
import {
  siradakiTaraf,
  type AnaDurum,
  type AnlasmaDurumu,
  type Eylem,
  type Taraf,
} from "./kurallar";

type GonderiTuru = Database["public"]["Enums"]["gonderi_turu"];

/** Toptan alımda siparişi üretici değil toptancı yürütür. */
export function tarafAdi(taraf: Taraf, tur: GonderiTuru): "alıcı" | "üretici" | "toptancı" {
  if (taraf === "alici") return "alıcı";
  return tur === "toptan_alim" ? "toptancı" : "üretici";
}

const BULUNMA = { alıcı: "alıcıda", üretici: "üreticide", toptancı: "toptancıda" } as const;
const TAMLAYAN = { alıcı: "Alıcının", üretici: "Üreticinin", toptancı: "Toptancının" } as const;
const YALIN = { alıcı: "Alıcı", üretici: "Üretici", toptancı: "Toptancı" } as const;

/** "sıra sizde", "sıra üreticide" */
export function siraMetni(taraf: Taraf, tur: GonderiTuru, ben: Taraf): string {
  return taraf === ben ? "sıra sizde" : `sıra ${BULUNMA[tarafAdi(taraf, tur)]}`;
}

export type MetinBaglami = {
  durum: AnlasmaDurumu;
  numune: boolean;
  tur: GonderiTuru;
  /** Ekrana bakan taraf. */
  ben: Taraf;
};

type Adim = { siz: string; karsi: string };

function siradakiIs({ durum, numune, tur }: MetinBaglami): Adim | null {
  const uretim: Adim =
    tur === "toptan_alim"
      ? { siz: "siparişi hazırlamaya başladığınızda bildirin", karsi: "siparişi hazırlamaya başlaması" }
      : { siz: "üretime başladığınızda bildirin", karsi: "üretime başlaması" };
  switch (durum) {
    case "anlasildi":
      return {
        siz: "kaporayı firmanın hesabına gönderip burada bildirin",
        karsi: "kaporayı göndermesi",
      };
    case "kapora_gonderildi":
      return {
        siz: "kaporanın hesabınıza ulaşıp ulaşmadığını bildirin",
        karsi: "kaporayı aldığını onaylaması",
      };
    case "kapora_onaylandi":
      return numune
        ? { siz: "numuneyi gönderip burada bildirin", karsi: "numuneyi göndermesi" }
        : uretim;
    case "numune_gonderildi":
      return {
        siz: "numuneyi inceleyip onaylayın ya da düzeltme isteyin",
        karsi: "numuneyi inceleyip karar vermesi",
      };
    case "numune_onaylandi":
      return uretim;
    case "uretimde":
      return { siz: "ürünleri teslim ettiğinizde bildirin", karsi: "ürünleri teslim etmesi" };
    case "teslim_edildi":
      return {
        siz: "ürünleri kontrol edip teslimi onaylayın",
        karsi: "ürünleri kontrol edip teslimi onaylaması",
      };
    default:
      return null;
  }
}

/** "Şimdi ne olacak, sıra kimde": her durum için tek cümle. */
export function durumCumlesi(baglam: MetinBaglami): string {
  if (baglam.durum === "tamamlandi") return "Sipariş tamamlandı; yapılacak adım kalmadı.";
  if (baglam.durum === "iptal") return "Anlaşma iptal edildi; yapılacak adım kalmadı.";
  if (baglam.durum === "itirazda") {
    return "İtiraz açıldığı için sipariş durdu: yöneticinin kararı bekleniyor.";
  }
  const taraf = siradakiTaraf(baglam)!;
  const is = siradakiIs(baglam)!;
  if (taraf === baglam.ben) return `Sıra sizde: ${is.siz}.`;
  return `Sıra ${BULUNMA[tarafAdi(taraf, baglam.tur)]}: ${is.karsi} bekleniyor.`;
}

/** Adım çubuğundaki adlar: yapılacak işin kendisi. */
export function adimAdi(durum: AnaDurum, tur: GonderiTuru): string {
  switch (durum) {
    case "anlasildi":
      return "Anlaşma";
    case "kapora_gonderildi":
      return "Kapora gönderimi";
    case "kapora_onaylandi":
      return "Kapora onayı";
    case "numune_gonderildi":
      return "Numune gönderimi";
    case "numune_onaylandi":
      return "Numune onayı";
    case "uretimde":
      return tur === "toptan_alim" ? "Hazırlığa başlama" : "Üretime başlama";
    case "teslim_edildi":
      return "Teslim";
    case "tamamlandi":
      return "Teslim onayı";
  }
}

/** Zaman çizelgesindeki olayın adı. Geri dönüşler kendi adıyla yazılır. */
export function olayAdi(onceki: AnlasmaDurumu | null, yeni: AnlasmaDurumu): string {
  if (onceki === "kapora_gonderildi" && yeni === "anlasildi") return "Kaporanın ulaşmadığı bildirildi";
  if (onceki === "numune_gonderildi" && yeni === "kapora_onaylandi") return "Numunede düzeltme istendi";
  if (yeni === "itirazda") return "İtiraz açıldı";
  if (onceki === "itirazda") {
    if (yeni === "iptal") return "İtiraz kararı: anlaşma iptal edildi";
    if (yeni === "tamamlandi") return "İtiraz kararı: sipariş tamamlandı sayıldı";
    return "İtiraz kararı: sipariş kaldığı adımdan sürüyor";
  }
  return ANLASMA_DURUMU_ETIKETI[yeni];
}

export type EylemMetni = {
  /** Sayfadaki düğme. */
  dugme: string;
  soru: string;
  /** Onay penceresinde: bu adımdan sonra ne olacağı. */
  sonuc: string;
  onayla: string;
  /** Açıklama alanının etiketi; yoksa alan gösterilmez. */
  aciklama?: string;
  /** Adımdan sonra sayfada görünen ileti. */
  ileti: string;
};

/** Eylemin ekran metinleri. `kapora_gonder` pencere değil form kullanır. */
export function eylemMetni(
  eylem: Exclude<Eylem, "kapora_gonder">,
  { tur, ben }: Pick<MetinBaglami, "tur" | "ben">,
): EylemMetni {
  const firma = tarafAdi("saglayici", tur);
  const karsi = tarafAdi(ben === "alici" ? "saglayici" : "alici", tur);
  const toptan = tur === "toptan_alim";
  switch (eylem) {
    case "kapora_onayla":
      return {
        dugme: "Kaporayı aldım",
        soru: "Kaporayı aldınız mı?",
        sonuc:
          "Tutarın hesabınıza geçtiğini banka hesabınızdan kontrol edin; dekont tek başına yeterli değildir. Bu onay geri alınamaz.",
        onayla: "Evet, aldım",
        ileti: "Kaporayı aldığınız kaydedildi.",
      };
    case "kapora_ulasmadi":
      return {
        dugme: "Kapora ulaşmadı",
        soru: "Kapora ulaşmadı mı?",
        sonuc: "Alıcı bu açıklamayı görür ve kaporayı yeniden bildirmesi istenir.",
        onayla: "Ulaşmadığını bildir",
        aciklama: "Açıklama",
        ileti: "Kaporanın ulaşmadığı alıcıya bildirildi.",
      };
    case "numune_gonder":
      return {
        dugme: "Numuneyi gönderdim",
        soru: "Numuneyi gönderdiniz mi?",
        sonuc: "Alıcı numuneyi inceleyip onaylar ya da düzeltme ister.",
        onayla: "Evet, gönderdim",
        aciklama: "Not",
        ileti: "Numunenin gönderildiği kaydedildi.",
      };
    case "numune_onayla":
      return {
        dugme: "Numuneyi onayla",
        soru: "Numune onaylansın mı?",
        sonuc: `${YALIN[firma]} siparişi bu numuneye göre hazırlar. Bu onay geri alınamaz.`,
        onayla: "Evet, onayla",
        ileti: "Numune onaylandı.",
      };
    case "numune_duzelt":
      return {
        dugme: "Düzeltme iste",
        soru: "Numunede düzeltme istensin mi?",
        sonuc: `${YALIN[firma]} açıklamanızı görür ve yeni numune gönderir.`,
        onayla: "Düzeltme iste",
        aciklama: "Neyin düzeltilmesini istiyorsunuz?",
        ileti: "Düzeltme isteğiniz iletildi.",
      };
    case "uretime_basla":
      return {
        dugme: toptan ? "Hazırlığa başladım" : "Üretime başladım",
        soru: toptan ? "Siparişi hazırlamaya başladınız mı?" : "Üretime başladınız mı?",
        sonuc: "Alıcı siparişinin hazırlandığını görür. Bu adım geri alınamaz.",
        onayla: "Evet, başladım",
        ileti: toptan ? "Hazırlığa başladığınız kaydedildi." : "Üretime başladığınız kaydedildi.",
      };
    case "teslim_et":
      return {
        dugme: "Teslim ettim",
        soru: "Ürünleri teslim ettiniz mi?",
        sonuc: "Alıcı ürünleri kontrol edip teslimi onaylar. Bu adım geri alınamaz.",
        onayla: "Evet, teslim ettim",
        aciklama: "Not",
        ileti: "Teslim kaydedildi.",
      };
    case "tamamla":
      return {
        dugme: "Teslimi onayla",
        soru: "Teslim onaylansın mı?",
        sonuc:
          "Sipariş tamamlanır ve bundan sonra itiraz açılamaz. Eksik ya da kusurlu ürün varsa onaylamayın.",
        onayla: "Evet, onayla",
        ileti: "Sipariş tamamlandı.",
      };
    case "iptal":
      return {
        dugme: "Anlaşmayı iptal et",
        soru: "Anlaşma iptal edilsin mi?",
        sonuc: `${YALIN[karsi]} gerekçenizi görür. İptal geri alınamaz; ilan için yeniden teklif alınabilir.`,
        onayla: "Anlaşmayı iptal et",
        aciklama: "İptal gerekçesi",
        ileti: "Anlaşma iptal edildi.",
      };
    case "itiraz":
      return {
        dugme: "İtiraz aç",
        soru: "İtiraz açılsın mı?",
        sonuc: `Sipariş durur ve yönetici karar verene kadar ilerlemez. Yazdıklarınızı ${karsi} ve yönetici görür; yönetici mesajlarınızı ve dekontu da okur. İtiraz geri alınamaz.`,
        onayla: "İtirazı aç",
        aciklama: "Ne oldu?",
        ileti: "İtirazınız kaydedildi ve sipariş durdu.",
      };
  }
}

/** Son olayın açıklamasının başlığı: "Üreticinin açıklaması". Taraf yoksa yöneticidir. */
export function aciklamaBasligi(taraf: Taraf | null, tur: GonderiTuru, ben: Taraf): string {
  if (!taraf) return "Yöneticinin kararı";
  return taraf === ben ? "Açıklamanız" : `${TAMLAYAN[tarafAdi(taraf, tur)]} açıklaması`;
}
