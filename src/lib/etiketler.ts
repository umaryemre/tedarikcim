import type { Database } from "@/lib/supabase/veritabani";

type Turler = Database["public"]["Enums"];

/**
 * Durum ve türlerin Türkçe etiketleri. Ekranlarda başka yerde etiket yazılmaz;
 * her ekran aynı adı buradan alır.
 */

export const ROL_ETIKETI: Record<Turler["rol"], string> = {
  alici: "Alıcı",
  uretici: "Üretici",
  toptanci: "Toptancı",
  yonetici: "Yönetici",
};

export const GONDERI_TURU_ETIKETI: Record<Turler["gonderi_turu"], string> = {
  uretim_talebi: "Üretim talebi",
  toptan_alim: "Toptan alım",
  stok_ilani: "Stok ilanı",
};

export const GORUNURLUK_ETIKETI: Record<Turler["gorunurluk"], string> = {
  herkes: "Herkese açık",
  dogrulanmis: "Yalnızca doğrulanmış firmalar",
};

export const GONDERI_DURUMU_ETIKETI: Record<Turler["gonderi_durumu"], string> = {
  yayinda: "Yayında",
  kapandi: "Kapandı",
  kaldirildi: "Kaldırıldı",
};

export const TEKLIF_DURUMU_ETIKETI: Record<Turler["teklif_durumu"], string> = {
  beklemede: "Beklemede",
  kabul: "Kabul edildi",
  ret: "Reddedildi",
  geri_cekildi: "Geri çekildi",
  suresi_doldu: "Süresi doldu",
};

export const ANLASMA_DURUMU_ETIKETI: Record<Turler["anlasma_durumu"], string> = {
  anlasildi: "Anlaşıldı",
  kapora_gonderildi: "Kapora gönderildi",
  kapora_onaylandi: "Kapora onaylandı",
  numune_gonderildi: "Numune gönderildi",
  numune_onaylandi: "Numune onaylandı",
  uretimde: "Üretimde",
  teslim_edildi: "Teslim edildi",
  tamamlandi: "Tamamlandı",
  iptal: "İptal edildi",
  itirazda: "İtirazda",
};

export const BASVURU_DURUMU_ETIKETI: Record<Turler["basvuru_durumu"], string> = {
  beklemede: "İnceleniyor",
  onaylandi: "Onaylandı",
  reddedildi: "Reddedildi",
};

export const ITIRAZ_DURUMU_ETIKETI: Record<Turler["itiraz_durumu"], string> = {
  acik: "Açık",
  yanitlandi: "Yanıtlandı",
  karara_baglandi: "Karara bağlandı",
};

export const ITIRAZ_NEDENI_ETIKETI: Record<Turler["itiraz_nedeni"], string> = {
  kapora: "Kapora anlaşmazlığı",
  gecikme: "Teslim gecikti",
  kalite: "Ürün kusurlu ya da numuneye uymuyor",
  eksik_teslim: "Eksik ya da yanlış teslim",
  iletisim: "Karşı taraf yanıt vermiyor",
  diger: "Diğer",
};

export const ITIRAZ_SONUCU_ETIKETI: Record<Turler["itiraz_sonucu"], string> = {
  surdur: "Sipariş sürüyor",
  iptal: "Anlaşma iptal edildi",
  tamamlandi: "Sipariş tamamlandı sayıldı",
};

export const SIKAYET_NEDENI_ETIKETI: Record<Turler["sikayet_nedeni"], string> = {
  yaniltici: "Yanıltıcı ya da sahte bilgi",
  yasak_urun: "Yasak ya da taklit ürün",
  iletisim_bilgisi: "Telefon, IBAN ya da dış bağlantı içeriyor",
  mukerrer: "Aynı ilan tekrar tekrar açılmış",
  diger: "Diğer",
};

export const SIKAYET_DURUMU_ETIKETI: Record<Turler["sikayet_durumu"], string> = {
  yeni: "Yeni",
  hakli: "İlan kaldırıldı",
  yersiz: "Yersiz bulundu",
};

/** İzinli kapora oranları (yüzde). Veritabanındaki check kısıtıyla aynıdır. */
export const KAPORA_ORANLARI = [10, 30, 50] as const;

/**
 * Veritabanı kısıt adı → ekranda gösterilecek Türkçe ileti.
 * Postgres hata iletisindeki `constraint "<ad>"` kısmından okunur.
 */
export const KISIT_ILETILERI: Record<string, string> = {
  gonderiler_adet_pozitif: "Adet sıfırdan büyük olmalıdır.",
  gonderiler_butce_negatif_degil: "Bütçe eksi olamaz.",
  gonderiler_baslik_uzunluk: "Başlık 5 ile 160 karakter arasında olmalıdır.",
  gonderiler_aciklama_uzunluk: "Açıklama en fazla 5000 karakter olabilir.",
  gonderi_parcalari_ad_uzunluk: "Parça adı 2 ile 120 karakter arasında olmalıdır.",
  gonderi_parcalari_aciklama_uzunluk: "Parça açıklaması en fazla 1000 karakter olabilir.",
  gonderi_gorselleri_sira_aralik: "Bir ilana en fazla 5 görsel eklenebilir.",
  gonderi_parcalari_adet_pozitif: "Parça adedi sıfırdan büyük olmalıdır.",
  stok_urunleri_ad_uzunluk: "Ürün adı 3 ile 160 karakter arasında olmalıdır.",
  stok_urunleri_aciklama_uzunluk: "Açıklama en fazla 3000 karakter olabilir.",
  stok_urunleri_stok_negatif_degil: "Stok adedi eksi olamaz.",
  fiyat_kademeleri_adet_pozitif: "Kademe adedi sıfırdan büyük olmalıdır.",
  fiyat_kademeleri_fiyat_negatif_degil: "Fiyat eksi olamaz.",
  fiyat_kademeleri_fiyat_artamaz: "Adet arttıkça birim fiyat artamaz.",
  fiyat_kademeleri_sayi: "Bir ürünün en az 1, en fazla 10 fiyat kademesi olabilir.",
  fiyat_kademeleri_adet_tekil: "Bu adet için zaten bir fiyat kademesi var.",
  teklifler_fiyat_negatif_degil: "Fiyat eksi olamaz.",
  teklifler_en_az_adet_pozitif: "En az adet sıfırdan büyük olmalıdır.",
  teklifler_sure_pozitif: "Teslim süresi en az 1 gün olmalıdır.",
  teklifler_kalip_negatif_degil: "Kalıp maliyeti eksi olamaz.",
  teklifler_sinirlar: "Fiyat, adet, süre ya da ücret izin verilen sınırların dışında.",
  teklifler_numune_ucreti_tutarli: "Numune göndermiyorsanız numune ücreti yazılamaz.",
  teklifler_gecerlilik_aralik: "Geçerlilik tarihi bugün ile 180 gün sonrası arasında olmalıdır.",
  teklifler_kapsam_acik: "Bu kapsam için anlaşma yapılmış; yeni teklif alınmıyor.",
  teklifler_parca_fk: "Teklif verilmiş parça listeden çıkarılamaz.",
  gonderiler_teklifli_adet: "Bekleyen ya da kabul edilmiş teklif varken talebin adedi değiştirilemez.",
  gonderi_parcalari_teklifli_adet:
    "Bekleyen ya da kabul edilmiş teklif varken parçanın adedi değiştirilemez.",
  gonderiler_teklifli_icerik:
    "Bekleyen teklif varken açıklama değiştirilemez; firmalar bu metne göre teklif verdi. Önce teklifleri sonuçlandırın ya da firmalara mesaj yazın.",
  gonderi_parcalari_teklifli_icerik:
    "Bekleyen teklif varken parçalar değiştirilemez; firmalar bu listeye göre teklif verdi. Önce teklifleri sonuçlandırın ya da firmalara mesaj yazın.",
  gonderi_parcalari_sayi: "Bir talebe en fazla 20 parça eklenebilir.",
  firmalar_yetenek_uzunluk: "Yeteneklerden biri çok uzun ya da boş.",
  stok_urunleri_kaldirildi: "Yönetici tarafından kaldırılan ürün kataloğa geri konamaz.",
  kapora_kayitlari_dekont_yok: "Dekont dosyası yüklenememiş. Dosyayı yeniden seçip gönderin.",
  teklifler_kapora_orani_gecerli: "Kapora oranı yüzde 10, 30 ya da 50 olmalıdır.",
  gonderiler_anlasma_tamam: "Bu talep için anlaşma yapıldı; ilan yeniden açılamaz.",
  teklifler_bekleyen_tekil: "Bu ilana zaten bekleyen bir teklifiniz var.",
  firmalar_kapora_orani_gecerli: "Kapora oranı yüzde 10, 30 ya da 50 olmalıdır.",
  firmalar_sahip_tekil: "Bu hesabın zaten bir firması var.",
  dogrulama_basvurulari_vergi_no_bicim: "Vergi numarası 10 ya da 11 haneli olmalıdır.",
  dogrulama_basvurulari_ret_gerekcesi_gerekli: "Ret için gerekçe yazmalısınız.",
  dogrulama_basvurulari_bekleyen_tekil: "Bu firma için zaten inceleniyor olan bir başvuru var.",
  profiller_telefon_bicim: "Telefon numarası geçerli biçimde değil.",
  mesajlar_icerik_uzunluk: "Mesaj 1 ile 2000 karakter arasında olmalıdır.",
  puanlar_puan_aralik: "Puan 1 ile 5 arasında olmalıdır.",
  puanlar_anlasma_puanlayan_tekil: "Bu anlaşma için zaten puan verdiniz.",
  puanlar_yorum_uzunluk: "Yorum en fazla 1000 karakter olabilir.",
  itirazlar_gerekce_uzunluk: "İtiraz gerekçesi 10 ile 2000 karakter arasında olmalıdır.",
  anlasma_olaylari_aciklama_uzunluk: "Açıklama en fazla 1000 karakter olabilir.",
  kapora_kayitlari_tarih_aralik: "Gönderim tarihi anlaşma günü ile bugün arasında olmalıdır.",
  kapora_kayitlari_tutar_pozitif: "Kapora tutarı sıfırdan büyük olmalıdır.",
  anlasmalar_kapora_orani_gecerli: "Kapora oranı yüzde 10, 30 ya da 50 olmalıdır.",
  ilan_sikayetleri_bekleyen_tekil: "Bu ilan için incelenmeyi bekleyen bir şikâyetiniz var.",
  ilan_sikayetleri_aciklama_gerekli: "“Diğer” nedeninde en az 10 karakterlik açıklama yazmalısınız.",
  ilan_sikayetleri_aciklama_uzunluk: "Açıklama en fazla 1000 karakter olabilir.",
  kullanici_rolleri_tekil: "Bu rol hesabınıza zaten ekli.",
};

/** Postgres hata iletisinden kısıt adını bulup Türkçe iletiyi döndürür. */
export function kisitIletisi(hataMetni: string): string | null {
  const eslesme = /constraint "([^"]+)"/.exec(hataMetni);
  if (!eslesme) return null;
  return KISIT_ILETILERI[eslesme[1]] ?? null;
}
