# Faz 8 – Yayın

**Dal:** `faz-8-yayin` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 7

## Amaç

Uygulamayı kendi alan adında, SSL ile, gerçek sunucuda çalışır hale getirmek ve teslim dosyasını tamamlamak.

## Yapılacaklar

### Yayına hazırlık (form E)
- [ ] Üretim derlemesinin (`npm run build`, `npm run start`) yerelde denenmesi
- [ ] Ortam değişkenlerinin listesi; canlı ve yerel değerlerin ayrılması
- [ ] Uygulama açılışında eksik ortam değişkeninin anlaşılır hatayla bildirilmesi
- [ ] Site başlığı, açıklaması, simgesi, `robots.txt` ve site haritası
- [ ] Kullanım koşulları ve KVKK aydınlatma metni sayfaları
- [ ] Türkçe 404 ve genel hata sayfaları

### Canlı veritabanı
- [ ] Canlı Supabase projesi; geçişlerin sırayla uygulanması
- [ ] Deneme hesaplarının parolalarının canlıya özel belirlenmesi
- [ ] Örnek verinin "örnek" olduğu belli olacak biçimde yüklenmesi
- [ ] Kimlik e-postalarının yönlendirme adreslerinin canlı alan adına ayarlanması
- [ ] Yedek alma ve geri dönüş adımlarının yazılması

### Yayın (form F)
- [ ] Vercel projesi ve GitHub bağlantısı; `main` dalından otomatik yayın
- [ ] Ortam değişkenlerinin Vercel'e girilmesi
- [ ] Alan adının yönlendirilmesi ve SSL sertifikasının doğrulanması
- [ ] `www` ve `http` adreslerinin tek adrese yönlenmesi

### Canlı duman testi
- [ ] Dört rolle giriş
- [ ] Talep → teklif → kabul → ilk sipariş adımı
- [ ] Dosya yükleme, anlık mesaj ve yapay zekâ özelliği
- [ ] Telefonda gerçek cihazla deneme

### Teslim
- [ ] `README.md` künyesinde canlı adres, öğrenci bilgileri ve teslim tarihi
- [ ] `docs/TEST_RAPORU.md` dosyasına canlı test sonuçları
- [ ] Hocanın formundaki A–F maddelerinin tek tek kontrolü
- [ ] `docs/oturumlar/faz-8.md`; son birleştirme isteği ve `v1.0.0` etiketi

## Dokunulacak alanlar

`README.md`, `docs/`, `src/app/` (yasal sayfalar, hata sayfaları, üst veriler), `next.config.ts`, Vercel ve Supabase panelleri (depo dışında)

## Kabul ölçütleri

- [ ] Site kendi alan adında `https://` ile, uyarısız açılır
- [ ] Canlı duman testinin tamamı geçer
- [ ] Depoda ve geçmişinde gizli anahtar yoktur
- [ ] Önceki sürüme dönüş bir kez denenmiştir
- [ ] README'deki her bağlantı çalışır

## Kapsam dışı

Gerçek ödeme altyapısı, mobil uygulama mağazaları, reklam ve pazarlama, sürekli izleme hizmeti.

## Dört ilke

**Güvenlik**
- [ ] Canlı anahtarlar yalnızca Vercel ve Supabase panellerinde tutulur; yerelde kullanılmaz
- [ ] Yönetici hesabı güçlü parolayla açılır; deneme yöneticisi canlıda bulunmaz
- [ ] Claude API'de aylık harcama sınırı tanımlanır

**Performans ve hız**
- [ ] Sunucu işlevleri ile veritabanı aynı bölgede çalışır
- [ ] Lighthouse ölçümü canlı adreste yinelenir ve rapora yazılır

**Kullanıcı deneyimi**
- [ ] İlk kez gelen ziyaretçi, ana sayfada platformun ne yaptığını tek bakışta anlar
- [ ] Sistemdeki verinin örnek olduğu demoda açıkça belirtilir

**Ön yüz tasarım kalitesi**
- [ ] Bağlantı paylaşıldığında görünen başlık ve görsel hazırdır
- [ ] Hata ve yasal sayfalar uygulamanın kendi düzenini kullanır
