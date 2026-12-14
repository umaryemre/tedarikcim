# Faz 1 – Veri Modeli ve Kimlik

**Dal:** `faz-1-veri-modeli` · **Model / efor:** Opus / high (şema, RLS), Opus / medium (ekranlar, örnek veri) · **Önkoşul:** Faz 0

## Amaç

Projenin bütün tablolarını, yetki kurallarını ve kimlik akışını kurmak. Faz sonunda alıcı, üretici, toptancı ve yönetici hesaplarıyla giriş yapılabilir; her rol yalnızca yetkisi olan veriyi görür.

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

### Kimlik ve profil
- [ ] Sunucu ve tarayıcı için Supabase istemcileri, oturum yenileme
- [ ] Kayıt, giriş, çıkış, parola sıfırlama ekranları
- [ ] Kayıtta rol seçimi (birden fazla seçilebilir; yönetici seçeneği yok)
- [ ] Profil ve firma düzenleme; üreticide kapora oranı ve üretim yetenekleri
- [ ] Sunucuda oturum ve rol kontrolü yapan ortak yardımcılar

### Doğrulama başvurusu
- [ ] Vergi numarası biçim ve sağlama basamağı kontrolü (saf işlev, birim testli)
- [ ] Vergi levhası yükleme (PDF/JPG/PNG, en fazla 5 MB) ve başvuru durumu ekranı
- [ ] Yöneticinin başvuruyu onaylayıp reddedebildiği sade ekran (tam panel Faz 5'te)

### Örnek veri, test ve belge
- [ ] Tekrar çalıştırılabilir örnek veri: 50 üretici, 20 toptancı, 30 talep, dört rol için birer deneme hesabı
- [ ] Yetki testleri: dört rol ve oturumsuz ziyaretçi için okuma/yazma denemeleri
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-1.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`supabase/migrations/`, `supabase/seed.sql`, `src/lib/supabase/`, `src/lib/yetki/`, `src/lib/dogrulama/`, `src/app/(kimlik)/`, `src/app/(uygulama)/profil/`, `src/app/(uygulama)/dogrulama/`, `src/app/yonetim/dogrulamalar/`

## Kabul ölçütleri

- [ ] Boş veritabanında geçişler ve örnek veri tek komutla hatasız yüklenir
- [ ] Dört rolle giriş yapılır; her rol kendi menüsünü görür
- [ ] Başka firmanın vergi levhasına, bağlantısı bilinse bile erişilemez
- [ ] RLS'siz tablo sayısı sıfırdır; yetki testleri geçer
- [ ] Geçersiz vergi numarası hem arayüzde hem sunucuda reddedilir
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Akış ve ilan ekranları (Faz 2), teklif (Faz 3), sipariş durum geçişleri (Faz 4), gerçek GİB sorgusu, sosyal medya hesabıyla giriş.

## Dört ilke

**Güvenlik**
- [ ] Rol ve doğrulama bilgisi istemciden değil, veritabanından okunur
- [ ] Supabase'in yönetici anahtarı yalnızca sunucu dosyalarında kullanılır, `NEXT_PUBLIC_` öneki almaz
- [ ] Giriş ve kayıtta hız sınırı; hata mesajı e-postanın kayıtlı olup olmadığını açık etmez
- [ ] Vergi levhası en fazla 5 dakika geçerli imzalı bağlantıyla açılır

**Performans ve hız**
- [ ] RLS kurallarında kullanılan her sütunda dizin
- [ ] RLS içinde `auth.uid()`, satır başına yeniden hesaplanmasın diye `(select auth.uid())` biçiminde yazılır

**Kullanıcı deneyimi**
- [ ] Kayıt formu tek sayfada ve en az alanla; firma bilgileri sonradan tamamlanır
- [ ] Doğrulama başvurusunun durumu ve ret gerekçesi kullanıcıya görünür

**Ön yüz tasarım kalitesi**
- [ ] Bütün formlar aynı alan bileşenini kullanır (etiket, alan, yardım metni, hata)
- [ ] "Doğrulanmış" rozeti tek bileşendir; renk dışında simge ve metin de taşır
