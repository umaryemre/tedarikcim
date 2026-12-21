# Faz 2 – Veri Modeli ve Yetki

**Dal:** `faz-2-veri-modeli` · **Model / efor:** Opus / high · **Önkoşul:** Faz 1

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Adlandırma, Roller, Tablolar, Sabit değerler, Anlaşma durumları · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`

## Amaç

Projenin bütün tablolarını, satır düzeyi yetki kurallarını (RLS), dosya depolarını ve örnek veriyi kurmak. Sonraki fazlar bu temelin üstüne yalnızca ekran ve iş kuralı ekler.

## Yapılacaklar

### Şema ve geçişler
- [x] Numaralandırılmış türler: rol, gönderi türü, görünürlük, teklif durumu, anlaşma durumu, başvuru durumu, itiraz durumu
- [x] Kimlik tabloları: `profiller`, `kullanici_rolleri`, `firmalar`, `dogrulama_basvurulari`
- [x] İlan tabloları: `kategoriler`, `gonderiler`, `gonderi_parcalari`, `stok_urunleri`, `fiyat_kademeleri`
- [x] İş tabloları: `teklifler`, `anlasmalar`, `anlasma_olaylari`, `kapora_kayitlari`
- [x] İletişim ve güven tabloları: `sohbetler`, `mesajlar`, `bildirimler`, `puanlar`, `itirazlar`, `islem_kaydi`
- [x] Yabancı anahtarlar, `check` kısıtları (adet > 0, fiyat ≥ 0, kapora oranı 10/30/50) ve dizinler
- [x] Veritabanı türlerinin TypeScript'e üretilmesi

### Yetki (RLS)
- [x] Her tabloda RLS açık; kural yazılmamış tablo kalmadığını denetleyen sorgu
- [x] Yardımcı işlevler: rol, doğrulanma ve yöneticilik kontrolü (sabit `search_path` ile)
- [x] Kullanıcının kendine yönetici rolü ya da doğrulanmış rozeti verememesi
- [x] Özel depolar: `vergi-levhalari`, `dekontlar`; herkese açık depo: `urun-gorselleri`

### Örnek veri
- [x] Tekrar çalıştırılabilir örnek veri: 50 üretici, 20 toptancı, 30 talep, dört rol için birer deneme hesabı

### Test ve belge
- [x] Yetki testleri: dört rol ve oturumsuz ziyaretçi için okuma/yazma denemeleri
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-2.md`
- [x] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`supabase/migrations/`, `supabase/seed.sql`, `src/lib/supabase/` (üretilen türler), yetki testleri

## Kabul ölçütleri

- [x] Boş veritabanında geçişler ve örnek veri tek komutla hatasız yüklenir
- [x] RLS'siz tablo sayısı sıfırdır; yetki testleri geçer
- [x] Kullanıcı kendi rolünü ya da doğrulanma durumunu değiştiremez (test edilir)
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Giriş ve profil ekranları (Faz 3), ilan ekranları (Faz 4), sipariş durum geçişleri (Faz 7), vektör sütunları (Faz 12).

## Dört ilke

**Güvenlik**
- [x] Varsayılan kapalıdır: kural yazılmamış hiçbir tablo okunamaz ve yazılamaz
- [x] Yetkiyi yükselten işlevler (`security definer`) tek tek gerekçelendirilir

**Performans ve hız**
- [x] RLS kurallarında kullanılan her sütunda dizin
- [x] RLS içinde `auth.uid()`, satır başına yeniden hesaplanmasın diye `(select auth.uid())` biçiminde yazılır

**Kullanıcı deneyimi**
- [x] Örnek veri gerçekçi Türkçe firma, ürün ve şehir adları taşır
- [x] Veritabanı kısıtları adlandırılır; hata, ekranda Türkçe iletiye çevrilebilir

**Ön yüz tasarım kalitesi**
- [x] Durum ve türlerin Türkçe etiketleri tek dosyadadır; her ekranda aynı ad görünür
- [ ] Örnek görseller aynı en-boy oranındadır
