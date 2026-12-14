# Faz 3 – Kimlik, Profil ve Doğrulama

**Dal:** `faz-3-kimlik` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 2

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Klasör düzeni, Roller, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Kayıt, giriş, profil ve firma doğrulama akışını kurmak. Faz sonunda alıcı, üretici, toptancı ve yönetici hesaplarıyla giriş yapılabilir.

## Yapılacaklar

### Kimlik ve profil
- [ ] Sunucu ve tarayıcı için Supabase istemcileri, oturum yenileme
- [ ] Kayıt, giriş, çıkış, parola sıfırlama ekranları
- [ ] Kayıtta rol seçimi (birden fazla seçilebilir; yönetici seçeneği yok)
- [ ] Profil ve firma düzenleme; üreticide kapora oranı ve üretim yetenekleri
- [ ] Sunucuda oturum ve rol kontrolü yapan ortak yardımcılar

### Doğrulama başvurusu
- [ ] Vergi numarası biçim ve sağlama basamağı kontrolü (saf işlev, birim testli)
- [ ] Vergi levhası yükleme (PDF/JPG/PNG, en fazla 5 MB) ve başvuru durumu ekranı
- [ ] Yöneticinin başvuruyu onaylayıp reddedebildiği sade ekran (tam panel Faz 10'da)

### Test ve belge
- [ ] Her rol için giriş ve menü denemesi
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-3.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/lib/supabase/`, `src/lib/yetki/`, `src/lib/dogrulama/`, `src/app/(kimlik)/`, `src/app/(uygulama)/profil/`, `src/app/(uygulama)/dogrulama/`, `src/app/yonetim/dogrulamalar/`

## Kabul ölçütleri

- [ ] Dört rolle giriş yapılır; her rol kendi menüsünü görür
- [ ] Başka firmanın vergi levhasına, bağlantısı bilinse bile erişilemez
- [ ] Geçersiz vergi numarası hem arayüzde hem sunucuda reddedilir
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

İlan ekranları (Faz 4), tam yönetici paneli (Faz 10), gerçek GİB sorgusu, sosyal medya hesabıyla giriş.

## Dört ilke

**Güvenlik**
- [ ] Rol ve doğrulama bilgisi istemciden değil, veritabanından okunur
- [ ] Supabase'in yönetici anahtarı yalnızca sunucu dosyalarında kullanılır, `NEXT_PUBLIC_` öneki almaz
- [ ] Giriş ve kayıtta hız sınırı; hata mesajı e-postanın kayıtlı olup olmadığını açık etmez
- [ ] Vergi levhası en fazla 5 dakika geçerli imzalı bağlantıyla açılır

**Performans ve hız**
- [ ] Oturum ve rol bilgisi istek başına bir kez okunur
- [ ] Kimlik sayfaları sunucu bileşenidir; istemci kodu yalnızca formdadır

**Kullanıcı deneyimi**
- [ ] Kayıt formu tek sayfada ve en az alanla; firma bilgileri sonradan tamamlanır
- [ ] Doğrulama başvurusunun durumu ve ret gerekçesi kullanıcıya görünür

**Ön yüz tasarım kalitesi**
- [ ] Bütün formlar aynı alan bileşenini kullanır (etiket, alan, yardım metni, hata)
- [ ] "Doğrulanmış" rozeti tek bileşendir; renk dışında simge ve metin de taşır
