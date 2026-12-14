# Faz 15 – Yayına Hazırlık

**Dal:** `faz-15-yayina-hazirlik` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 14

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Klasör düzeni, Sayfa haritası · `.cursor/rules/` → `guvenlik.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Uygulamayı canlıya alınabilir duruma getirmek: üretim derlemesi, ortam değişkenleri, yasal sayfalar ve hata sayfaları (formun E maddesi).

## Yapılacaklar

### Üretim derlemesi ve ayarlar
- [ ] Üretim derlemesinin (`npm run build`, `npm run start`) yerelde denenmesi
- [ ] Ortam değişkenlerinin listesi; canlı ve yerel değerlerin ayrılması
- [ ] Uygulama açılışında eksik ortam değişkeninin anlaşılır hatayla bildirilmesi

### Sayfalar ve üst veriler
- [ ] Site başlığı, açıklaması, simgesi, `robots.txt` ve site haritası
- [ ] Kullanım koşulları ve KVKK aydınlatma metni sayfaları
- [ ] Türkçe 404 ve genel hata sayfaları

### Yayın planı
- [ ] Canlıya alma adımlarının ve geri dönüş yolunun `docs/YAYIN.md` dosyasına yazılması

### Test ve belge
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-15.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/` (yasal sayfalar, hata sayfaları, üst veriler), `next.config.ts`, `.env.example`, `docs/YAYIN.md`

## Kabul ölçütleri

- [ ] Üretim derlemesi yerelde `npm run start` ile açılır ve temel akışlar çalışır
- [ ] Eksik ortam değişkeninde uygulama hangi değişkenin eksik olduğunu söyler
- [ ] Depoda ve geçmişinde gizli anahtar yoktur
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Canlı sunucu, alan adı ve canlı veritabanı (Faz 16), yeni özellik.

## Dört ilke

**Güvenlik**
- [ ] Canlı ve yerel anahtarlar ayrıdır; hiçbiri depoda bulunmaz
- [ ] Hata sayfaları teknik ayrıntı ve sunucu bilgisi göstermez

**Performans ve hız**
- [ ] Değişmeyen sayfalar derleme sırasında hazırlanır
- [ ] Üretim derlemesindeki paket boyutu Faz 13 ölçümüyle karşılaştırılır

**Kullanıcı deneyimi**
- [ ] İlk kez gelen ziyaretçi, ana sayfada platformun ne yaptığını tek bakışta anlar
- [ ] Hata sayfası kullanıcıya dönebileceği bir yol sunar

**Ön yüz tasarım kalitesi**
- [ ] Bağlantı paylaşıldığında görünen başlık ve görsel hazırdır
- [ ] Hata ve yasal sayfalar uygulamanın kendi düzenini kullanır
