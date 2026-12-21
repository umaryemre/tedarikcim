# Faz 3 – Kimlik, Profil ve Doğrulama

**Dal:** `faz-3-kimlik` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 2

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Klasör düzeni, Roller, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Kayıt, giriş, profil ve firma doğrulama akışını kurmak. Faz sonunda alıcı, üretici, toptancı ve yönetici hesaplarıyla giriş yapılabilir.

## Yapılacaklar

### Kimlik ve profil
- [x] Sunucu ve tarayıcı için Supabase istemcileri, oturum yenileme
- [x] Kayıt, giriş, çıkış, parola sıfırlama ekranları
- [x] Kayıtta rol seçimi (birden fazla seçilebilir; yönetici seçeneği yok)
- [x] Profil ve firma düzenleme; üreticide kapora oranı ve üretim yetenekleri
- [x] Sunucuda oturum ve rol kontrolü yapan ortak yardımcılar

### Doğrulama başvurusu
- [x] Vergi numarası biçim ve sağlama basamağı kontrolü (saf işlev, birim testli)
- [x] Vergi levhası yükleme (PDF/JPG/PNG, en fazla 5 MB) ve başvuru durumu ekranı
- [x] Yöneticinin başvuruyu onaylayıp reddedebildiği sade ekran (tam panel Faz 10'da)

### Test ve belge
- [x] Her rol için giriş ve menü denemesi
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-3.md`
- [x] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/lib/supabase/`, `src/lib/yetki/`, `src/lib/dogrulama/`, `src/app/(kimlik)/`, `src/app/(uygulama)/profil/`, `src/app/(uygulama)/dogrulama/`, `src/app/yonetim/dogrulamalar/`

## Kabul ölçütleri

- [x] Dört rolle giriş yapılır; her rol kendi menüsünü görür
- [x] Başka firmanın vergi levhasına, bağlantısı bilinse bile erişilemez
- [x] Geçersiz vergi numarası hem arayüzde hem sunucuda reddedilir
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

İlan ekranları (Faz 4), tam yönetici paneli (Faz 10), gerçek GİB sorgusu, sosyal medya hesabıyla giriş.

## Dört ilke

**Güvenlik**
- [x] Rol ve doğrulama bilgisi istemciden değil, veritabanından okunur
- [x] Supabase'in yönetici anahtarı yalnızca sunucu dosyalarında kullanılır, `NEXT_PUBLIC_` öneki almaz
- [x] Giriş ve kayıtta hız sınırı; hata mesajı e-postanın kayıtlı olup olmadığını açık etmez
- [x] Vergi levhası en fazla 5 dakika geçerli imzalı bağlantıyla açılır

**Performans ve hız**
- [x] Oturum ve rol bilgisi istek başına bir kez okunur
- [x] Kimlik sayfaları sunucu bileşenidir; istemci kodu yalnızca formdadır

**Kullanıcı deneyimi**
- [x] Kayıt formu tek sayfada ve en az alanla; firma bilgileri sonradan tamamlanır
- [x] Doğrulama başvurusunun durumu ve ret gerekçesi kullanıcıya görünür

**Ön yüz tasarım kalitesi**
- [x] Bütün formlar aynı alan bileşenini kullanır (etiket, alan, yardım metni, hata)
- [x] "Doğrulanmış" rozeti tek bileşendir; renk dışında simge ve metin de taşır
