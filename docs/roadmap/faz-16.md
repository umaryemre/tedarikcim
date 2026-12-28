# Faz 16 – Canlı Yayın ve Teslim

**Dal:** `faz-16-canli` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 15

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Roller · `.cursor/rules/` → `guvenlik.mdc`

## Amaç

Uygulamayı kendi alan adında, SSL ile, gerçek sunucuda açmak ve teslim dosyasını tamamlamak (formun F maddesi).

## Yapılacaklar

### Canlı veritabanı
- [ ] Canlı Supabase projesi; geçişlerin sırayla uygulanması
- [ ] Deneme hesaplarının parolalarının canlıya özel belirlenmesi
- [ ] Örnek verinin "örnek" olduğu belli olacak biçimde yüklenmesi
- [ ] Kimlik e-postalarının yönlendirme adreslerinin canlı alan adına ayarlanması
- [x] Yedek alma ve geri dönüş adımlarının yazılması

### Yayın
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
- [ ] `README.md` künyesinde canlı adres ve teslim tarihi
- [ ] `docs/TEST_RAPORU.md` dosyasına canlı test sonuçları
- [ ] Hocanın formundaki A–F maddelerinin tek tek kontrolü
- [ ] `v1.0.0` etiketi

### Test ve belge
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-16.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`README.md`, `docs/`, Vercel ve Supabase panelleri (depo dışında)

## Kabul ölçütleri

- [ ] Site kendi alan adında `https://` ile, uyarısız açılır
- [ ] Canlı duman testinin tamamı geçer
- [ ] Önceki sürüme dönüş bir kez denenmiştir
- [ ] README'deki her bağlantı çalışır
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Gerçek ödeme altyapısı, mobil uygulama mağazaları, reklam ve pazarlama, sürekli izleme hizmeti.

## Dört ilke

**Güvenlik**
- [ ] Canlı anahtarlar yalnızca Vercel ve Supabase panellerinde tutulur; yerelde kullanılmaz
- [ ] Yönetici hesabı güçlü parolayla açılır; deneme yöneticisi canlıda bulunmaz
- [ ] Venice API anahtarında aylık harcama sınırı tanımlanır

**Performans ve hız**
- [ ] Sunucu işlevleri ile veritabanı aynı bölgede çalışır
- [ ] Lighthouse ölçümü canlı adreste yinelenir ve rapora yazılır

**Kullanıcı deneyimi**
- [x] Sistemdeki verinin örnek olduğu demoda açıkça belirtilir
- [ ] Canlı sitede yarım kalmış bağlantı ya da boş sayfa yoktur

**Ön yüz tasarım kalitesi**
- [ ] Canlı görünüm yerelle aynıdır; yazı tipi ve görseller eksiksiz yüklenir
- [ ] Gerçek telefonda düzen ve dokunma alanları kontrol edilir
