# Faz 2 – Veri Modeli ve Yetki

**Dal:** `faz-2-veri-modeli` · **Model / efor:** Opus / high · **Önkoşul:** Faz 1

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Adlandırma, Roller, Tablolar, Sabit değerler, Anlaşma durumları · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`

## Amaç

Projenin bütün tablolarını, satır düzeyi yetki kurallarını (RLS), dosya depolarını ve örnek veriyi kurmak. Sonraki fazlar bu temelin üstüne yalnızca ekran ve iş kuralı ekler.

## Yapılacaklar

### Şema ve geçişler
- [ ] Numaralandırılmış türler: rol, gönderi türü, görünürlük, teklif durumu, anlaşma durumu, başvuru durumu, itiraz durumu
- [ ] Kimlik tabloları: `profiller`, `kullanici_rolleri`, `firmalar`, `dogrulama_basvurulari`
- [ ] İlan tabloları: `kategoriler`, `gonderiler`, `gonderi_parcalari`, `stok_urunleri`, `fiyat_kademeleri`
- [ ] İş tabloları: `teklifler`, `anlasmalar`, `anlasma_olaylari`, `kapora_kayitlari`
- [ ] İletişim ve güven tabloları: `sohbetler`, `mesajlar`, `bildirimler`, `puanlar`, `itirazlar`, `islem_kaydi`
- [ ] Yabancı anahtarlar, `check` kısıtları (adet > 0, fiyat ≥ 0, kapora oranı 10/30/50) ve dizinler
- [ ] Veritabanı türlerinin TypeScript'e üretilmesi

### Yetki (RLS)
- [ ] Her tabloda RLS açık; kural yazılmamış tablo kalmadığını denetleyen sorgu
- [ ] Yardımcı işlevler: rol, doğrulanma ve yöneticilik kontrolü (sabit `search_path` ile)
- [ ] Kullanıcının kendine yönetici rolü ya da doğrulanmış rozeti verememesi
- [ ] Özel depolar: `vergi-levhalari`, `dekontlar`; herkese açık depo: `urun-gorselleri`

### Örnek veri
- [ ] Tekrar çalıştırılabilir örnek veri: 50 üretici, 20 toptancı, 30 talep, dört rol için birer deneme hesabı

### Test ve belge
- [ ] Yetki testleri: dört rol ve oturumsuz ziyaretçi için okuma/yazma denemeleri
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-2.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`supabase/migrations/`, `supabase/seed.sql`, `src/lib/supabase/` (üretilen türler), yetki testleri

## Kabul ölçütleri

- [ ] Boş veritabanında geçişler ve örnek veri tek komutla hatasız yüklenir
- [ ] RLS'siz tablo sayısı sıfırdır; yetki testleri geçer
- [ ] Kullanıcı kendi rolünü ya da doğrulanma durumunu değiştiremez (test edilir)
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Giriş ve profil ekranları (Faz 3), ilan ekranları (Faz 4), sipariş durum geçişleri (Faz 7), vektör sütunları (Faz 12).

## Dört ilke

**Güvenlik**
- [ ] Varsayılan kapalıdır: kural yazılmamış hiçbir tablo okunamaz ve yazılamaz
- [ ] Yetkiyi yükselten işlevler (`security definer`) tek tek gerekçelendirilir

**Performans ve hız**
- [ ] RLS kurallarında kullanılan her sütunda dizin
- [ ] RLS içinde `auth.uid()`, satır başına yeniden hesaplanmasın diye `(select auth.uid())` biçiminde yazılır

**Kullanıcı deneyimi**
- [ ] Örnek veri gerçekçi Türkçe firma, ürün ve şehir adları taşır
- [ ] Veritabanı kısıtları adlandırılır; hata, ekranda Türkçe iletiye çevrilebilir

**Ön yüz tasarım kalitesi**
- [ ] Durum ve türlerin Türkçe etiketleri tek dosyadadır; her ekranda aynı ad görünür
- [ ] Örnek görseller aynı en-boy oranındadır
