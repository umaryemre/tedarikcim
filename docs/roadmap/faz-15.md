# Faz 15 – Yayına Hazırlık

**Dal:** `faz-15-yayina-hazirlik` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 14

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Klasör düzeni, Sayfa haritası · `.cursor/rules/` → `guvenlik.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Uygulamayı canlıya alınabilir duruma getirmek: üretim derlemesi, ortam değişkenleri, yasal sayfalar ve hata sayfaları (formun E maddesi).

## Yapılacaklar

### Üretim derlemesi ve ayarlar
- [x] Üretim derlemesinin (`npm run build`, `npm run start`) yerelde denenmesi
- [x] Ortam değişkenlerinin listesi; canlı ve yerel değerlerin ayrılması
- [x] Uygulama açılışında eksik ortam değişkeninin anlaşılır hatayla bildirilmesi

### Sayfalar ve üst veriler
- [x] Site başlığı, açıklaması, simgesi, `robots.txt` ve site haritası
- [x] Kullanım koşulları ve KVKK aydınlatma metni sayfaları
- [x] Türkçe 404 ve genel hata sayfaları

### Yayın planı
- [x] Canlıya alma adımlarının ve geri dönüş yolunun `docs/YAYIN.md` dosyasına yazılması

### Test ve belge
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-15.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/` (yasal sayfalar, hata sayfaları, üst veriler), `next.config.ts`, `.env.example`, `docs/YAYIN.md`

## Kabul ölçütleri

- [x] Üretim derlemesi yerelde `npm run start` ile açılır ve temel akışlar çalışır
- [x] Eksik ortam değişkeninde uygulama hangi değişkenin eksik olduğunu söyler
- [x] Depoda ve geçmişinde gizli anahtar yoktur
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Canlı sunucu, alan adı ve canlı veritabanı (Faz 16), yeni özellik.

## Dört ilke

**Güvenlik**
- [x] Canlı ve yerel anahtarlar ayrıdır; hiçbiri depoda bulunmaz
- [x] Hata sayfaları teknik ayrıntı ve sunucu bilgisi göstermez

**Performans ve hız**
- [x] Değişmeyen sayfalar derleme sırasında hazırlanır
- [x] Üretim derlemesindeki paket boyutu Faz 13 ölçümüyle karşılaştırılır

**Kullanıcı deneyimi**
- [x] İlk kez gelen ziyaretçi, ana sayfada platformun ne yaptığını tek bakışta anlar
- [x] Hata sayfası kullanıcıya dönebileceği bir yol sunar

**Ön yüz tasarım kalitesi**
- [x] Bağlantı paylaşıldığında görünen başlık ve görsel hazırdır
- [x] Hata ve yasal sayfalar uygulamanın kendi düzenini kullanır
