<div align="center">

**T.C. BARTIN ÜNİVERSİTESİ**
**BARTIN MESLEK YÜKSEKOKULU**
**ELEKTRONİK VE OTOMASYON BÖLÜMÜ**

Yapay Zekâ Operatörlüğü / Robotik ve Yapay Zekâ Programı

**2026 – 2027 EĞİTİM-ÖĞRETİM YILI**

# FİNAL PROJE DOSYASI

Yapay Zekâ Destekli Yazılım Geliştirme Süreçleri Proje Künyesi ve Teslim Formu

</div>

| Proje Künye Alanı | Proje Bilgileri |
|---|---|
| **Projenin Adı** | Tedarikçim |
| **Projenin Konusu ve Amacı** | Alıcıları üretici ve toptancılarla buluşturan, talep açma, teklif karşılaştırma ve sipariş takibi sağlayan yapay zekâ destekli B2B web platformu. |
| **Kullanılan Temel Teknolojiler** | Next.js, TypeScript, Supabase (PostgreSQL), Tailwind CSS, shadcn/ui, Venice API |
| **Canlı Sunucu (Demo) URL** | https://tedarikcim.vercel.app |
| **GitHub Kaynak Kod Linki** | https://github.com/umaryemre/tedarikcim |
| **Öğrencinin Adı Soyadı** | Yunus Emre Umar |
| **Öğrenci Numarası / Program** | 25018921057 / Yapay Zekâ Operatörlüğü |
| **Dersin Adı ve Kodu** | Yapay Zekâ ve Bulut Teknolojileri / YZP203 |
| **Danışman Öğretim Elemanı** | Öğr. Gör. Celal DEMİR |
| **Teslim Tarihi** | [teslim günü yazılacak] |

---

> 📖 **Siteyi nasıl kullanacağınızı mı arıyorsunuz?** → [**Kullanma Kılavuzu**](KULLANMA_KILAVUZU.md)

## Proje Özeti

Tedarikçim; alıcı, üretici, toptancı ve yönetici rollerinin bulunduğu bir B2B platformudur. Alıcı bir üretim ya da toptan alım talebi açar; üreticiler ve toptancılar bu talebe birim fiyat, en az adet, teslim süresi, numune ve kalıp maliyeti içeren teklifler verir. Alıcı teklifleri bir tabloda karşılaştırıp birini kabul ettiğinde anlaşma oluşur ve sipariş; kapora, numune, üretim ve teslim adımlarından geçerek izlenir. Platform para tutmaz; kapora doğrudan üreticiye gönderilir, sisteme yalnızca kaydı ve dekontu girilir. Firmalar vergi numarası ve vergi levhasıyla doğrulanır, anlaşmazlıkları yönetici çözer. Bir yapay zekâ yardımcısı serbest metinle yazılmış talebi teknik bir forma çevirir, ürünü parçalara ayırır ve sistemde uygun üretici arar.

Ayrıntılı açıklama için: [PROJE_MAKALESI.md](PROJE_MAKALESI.md)

## Kurulum

Gereksinimler: Node.js 24 ve npm 11 (geliştirmede Node 24.22.0, npm 11.19.1 kullanıldı). Yerel veritabanı için ayrıca Docker ya da OrbStack gerekir.

```bash
git clone https://github.com/umaryemre/tedarikcim.git
cd tedarikcim
npm install
npm run db:baslat            # Docker açık olmalı; ilk seferde imajları indirir
cp .env.example .env.local   # Değerler: npm run db:durum
npm run dev
```

Uygulama `http://localhost:3000` adresinde açılır.

### Yerel veritabanı

Docker açıkken:

```bash
npm run db:baslat    # Yerel Supabase'i başlatır
npm run db:durum     # Adresleri ve yerel anahtarları gösterir
npm run db:durdur    # Durdurur; veriler korunur
npm run db:sifirla   # Veritabanını baştan kurar: geçişler ve örnek veri
npm run test:yetki   # Yetki testleri (yerel Supabase açık olmalı)
npm run test:e2e     # Uçtan uca testler: uygulamayı derleyip gerçek tarayıcıyla dener
npm run db:tipler    # Veritabanı türlerini src/lib/supabase/veritabani.ts içine üretir
```

İlk başlatma birkaç GB imaj indirir ve bağlantı hızına göre uzun sürebilir. API `http://127.0.0.1:54321`, yerel e-posta kutusu `http://127.0.0.1:54324` adresindedir.

Uygulama çalışırken üç ortam değişkeni ister; adları `.env.example` dosyasındadır, değerler `.env.local` dosyasına yazılır ve depoya girmez. Derleme (`npm run build`) değişken gerektirmez. Yapay zekâ önerisi için isteğe bağlı `VENICE_API_KEY` eklenir; yoksa özellik kapalı görünür ve ilan elle açılır. Uygulama açılırken eksik ya da yanlış değişkeni adıyla günlüğe yazar. Canlıya alma adımları, canlı ve yerel değerlerin ayrımı ve geri dönüş yolu [docs/YAYIN.md](docs/YAYIN.md) dosyasındadır.

Kayıt ve parola e-postaları yerelde dışarı gitmez, `http://127.0.0.1:54324` adresinde okunur. Dört rolün deneme hesapları ve ortak parolaları `supabase/seed.sql` başında yazılıdır. `supabase/config.jsonc` değişince `npm run db:durdur` ve `npm run db:baslat` çalıştırılır.

### Denetim komutları

```bash
npm run lint         # ESLint denetimi
npm run typecheck    # TypeScript denetimi
npm test             # Birim testleri
npm run build        # Üretim derlemesi
```

### Canlıya geçiş

```bash
npm run canli:ornek-veri       # canlıya yüklenecek örnek veri (yöneticisiz, parolasız, "(Örnek)" adlı)
npm run canli:duman -- https://<alan-adı>   # https, yönlendirmeler, başlıklar, açık sayfalar
npm run test:canli             # dört rolle giriş ve temel akış (CANLI_* değişkenleriyle)
npm run belge:baglanti         # README ve belgelerdeki bağlantılar (--dis ile dış adresler)
```

Adımların sırası, gereken değişkenler ve `scripts/canli-denetim.sql`: [docs/YAYIN.md](docs/YAYIN.md).

Aynı dört denetim her birleştirme isteğinde GitHub Actions'ta da çalışır; ayrı işlerde yerel Supabase açılıp yetki ve uçtan uca testler de çalışır.

Uçtan uca testler (`npm run test:e2e`) Playwright ile Chromium kullanır; ilk kez `npx playwright install chromium` gerekir. Yerel Supabase açık olmalıdır. Uygulama 3100 portunda üretim derlemesiyle açılır. Her test kendi örnek hesaplarını açıp siler, testler paralel çalışır; sonuçlar [docs/TEST_RAPORU.md](docs/TEST_RAPORU.md) içindedir.

## Klasör Hiyerarşisi

Depoda bugün bulunan dosya ve klasörler:

```
tedarikcim/
├── README.md                     Proje dosyası: künye, kurulum, yapı (bu dosya)
├── KULLANMA_KILAVUZU.md          Siteyi kullanma adımları: alıcı, üretici, toptancı, yönetici
├── PROJE_MAKALESI.md             Proje makalesi: problem, mimari, hedef kitle, kazanımlar
├── CLAUDE.md                     Yapay zekâ oturumları için kısa kural özeti
├── .cursor/
│   └── rules/                    Dört ilkenin ayrıntılı kuralları
│       ├── README.md
│       ├── guvenlik.mdc
│       ├── performans.mdc
│       ├── kullanici-deneyimi.mdc
│       └── tasarim.mdc
├── docs/
│   ├── roadmap/                  Ana plan ve faz faz yol haritası
│   │   ├── README.md
│   │   ├── PLAN.md
│   │   └── faz-0.md … faz-16.md  Her faz için yapılacaklar listesi
│   ├── oturumlar/                Geliştirme oturumlarının özetleri
│   │   ├── README.md
│   │   └── faz-0.md … faz-16.md
│   ├── TEKNOLOJILER.md           Paketler, kesin sürümler, seçim nedenleri
│   ├── SOZLESME.md               Adlandırma, roller, tablolar, sayfa haritası
│   ├── KOD_HARITASI.md           Bugünkü dosyaların haritası
│   ├── TEST_RAPORU.md            Güvenlik, performans, uçtan uca ve canlı test sonuçları
│   ├── YAYIN.md                  Canlıya alma, denetim listesi, yedek ve geri dönüş
│   ├── TESLIM.md                 Formun A–F maddelerinin kontrolü
│   ├── SUNUM.md                  Canlı sitede tanıtım akışı
│   └── gorseller/                Kullanma kılavuzunun ekran görüntüleri
├── src/
│   ├── proxy.ts                  Oturum yenileme ve girişe yönlendirme
│   ├── app/                      Next.js App Router: kimlik, uygulama ve yönetim sayfaları
│   ├── components/
│   │   ├── ui/                   shadcn/ui bileşenleri
│   │   ├── ortak/                Form alanları, rozetler, menü, boş/yükleniyor/hata halleri
│   │   └── <modül>/              Modüle özgü formlar (kimlik, profil, dogrulama, gonderi, stok, teklif, anlasma, mesaj, bildirim)
│   └── lib/                      Supabase istemcileri, yetki, şemalar, sorgular, işlemler
├── supabase/
│   ├── config.jsonc              Yerel Supabase ayarları
│   ├── migrations/               Sıralı veritabanı geçişleri (tablolar, RLS, depolar)
│   ├── sablonlar/                Kayıt onayı ve parola sıfırlama e-postaları
│   └── seed.sql                  Örnek veri (yalnızca yerel)
├── tests/yetki/                  Gerçek yerel veritabanına karşı yetki testleri
├── e2e/                          Uçtan uca testler (Playwright): akışlar, uç durumlar, ekranlar
├── e2e-canli/                    Canlı adreste duman testi (dört rol, temel akış)
├── scripts/                      Yardımcı betikler: testler, canlı örnek veri, canlı denetim, duman testi
├── .github/workflows/
│   └── denetim.yml               Otomatik lint, tip denetimi, test, build, yetki ve uçtan uca testler
├── package.json                  Komutlar ve bağımlılıklar
├── package-lock.json             Kilitli sürümler
├── next.config.ts                Next.js ayarları
├── tsconfig.json                 TypeScript ayarları
├── eslint.config.mjs             Lint kuralları
├── vitest.config.mts             Birim testi ayarları
├── vitest.yetki.config.mts       Yetki testi ayarları
├── playwright.config.ts          Uçtan uca test ayarları
├── playwright.canli.config.ts    Canlı duman testi ayarları
├── vercel.json                   Vercel ayarı: sunucu bölgesi Frankfurt (fra1)
├── components.json               shadcn/ui ayarları
├── .env.example                  Ortam değişkeni adları
├── .nvmrc                        Node.js sürümü
└── .gitignore                    Depoya girmeyen dosyalar
```

## Dokümantasyon Yapısı

| Belge | Yol | İçerik | Formdaki karşılığı | Durum |
|---|---|---|---|---|
| Proje dosyası | [README.md](README.md) | Künye, özet, kurulum, klasör yapısı, belge listesi | Kapak sayfası, A | Hazır |
| Kullanma kılavuzu | [KULLANMA_KILAVUZU.md](KULLANMA_KILAVUZU.md) | Rol rol, ekran görüntülü kullanım adımları | — | Hazır |
| Proje makalesi | [PROJE_MAKALESI.md](PROJE_MAKALESI.md) | Problem tanımı, çözüm mimarisi, hedef kitle, kazanımlar | B | Hazır |
| Ana plan | [docs/roadmap/PLAN.md](docs/roadmap/PLAN.md) | Kapsam, teknoloji, çalışma düzeni, fazlar, form eşleşmesi | A, C-a | Hazır |
| Faz yol haritası | [docs/roadmap/](docs/roadmap/) | Her faz için amaç, yapılacaklar, kabul ölçütleri, dört ilke | C-a, C-c, C-d | Hazır |
| Teknolojiler ve sürümler | [docs/TEKNOLOJILER.md](docs/TEKNOLOJILER.md) | Paketlerin kesin sürümleri ve seçilme nedenleri | C-b | Hazır |
| Dört ilke | [.cursor/rules/](.cursor/rules/) | Güvenlik, performans, kullanıcı deneyimi, tasarım kuralları | C-d | Hazır |
| Kural özeti | [CLAUDE.md](CLAUDE.md) | Oturumların okuyacağı belgeler ve çalışma kuralları | C-d | Hazır |
| Ortak sözleşme | [docs/SOZLESME.md](docs/SOZLESME.md) | Klasör düzeni, adlandırma kuralları, sayfa haritası, roller | A, C-d | Hazır |
| Kod haritası | [docs/KOD_HARITASI.md](docs/KOD_HARITASI.md) | Dosya ve klasörlerin kısa haritası | A | Hazır (her faz sonunda güncellenir) |
| Oturum kayıtları | [docs/oturumlar/](docs/oturumlar/) | Her oturumda ne yapıldığı, hangi model, sonuç | D-a | Faz 0–16 kayıtları hazır |
| Test raporu | [docs/TEST_RAPORU.md](docs/TEST_RAPORU.md) | Testler, uç durumlar, sonuçlar | D-c | Güvenlik, performans, uçtan uca testler, uç durumlar ve canlıya geçiş provası hazır; gerçek kişilerle deneme ve canlı sonuçlar bekliyor |
| Yayın planı | [docs/YAYIN.md](docs/YAYIN.md) | Ortam değişkenleri, canlıya alma, denetim listesi, yedek ve geri dönüş | E, F | Hazır; canlı kurulum kullanıcıda |
| Teslim kontrolü | [docs/TESLIM.md](docs/TESLIM.md) | Formun A–F maddelerinin tek tek kontrolü | A–F | Hazır |
| Sunum notları | [docs/SUNUM.md](docs/SUNUM.md) | Canlı sitede 10–12 dakikalık tanıtım akışı, olası sorular | — | Hazır |

## GitHub

Kaynak kod: https://github.com/umaryemre/tedarikcim

Her faz ayrı bir dalda (`faz-N-...`) geliştirilir ve `main` dalına birleştirme isteğiyle (pull request) alınır. Commit mesajları Türkçedir ve `feat:`, `fix:`, `docs:`, `test:`, `chore:` önekleriyle yazılır.
