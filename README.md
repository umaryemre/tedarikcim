<div align="center">

**T.C. BARTIN ÜNİVERSİTESİ**
**BARTIN MESLEK YÜKSEKOKULU**
**ELEKTRONİK VE OTOMASYON BÖLÜMÜ**

**2026–2027 FİNAL PROJE DOSYASI**

</div>

| Alan | Bilgi |
|---|---|
| **Projenin Adı** | Tedarikçim |
| **Projenin Konusu ve Amacı** | Ürettirmek ya da toptan almak isteyen alıcıyı üretici ve toptancıyla buluşturan Türkçe B2B web platformu. Amaç; talep açma, teklif toplama, teklifleri karşılaştırma, anlaşma ve sipariş adımlarını izleme, doğrulanmış firmalarla güvenli iletişim kurma süreçlerini tek bir yerde toplamaktır. |
| **Kullanılan Temel Teknolojiler** | Next.js (App Router) + TypeScript, Supabase (PostgreSQL, Auth, Storage, Realtime), Tailwind CSS + shadcn/ui, Zod, Claude API, Vitest, Playwright |
| **Canlı Sunucu (Demo) URL** | [yayında eklenecek] |
| **GitHub Kaynak Kod Linki** | https://github.com/umaryemre/tedarikcim |
| **Öğrencinin Adı Soyadı** | [öğrenci dolduracak] |
| **Öğrenci Numarası / Program** | [öğrenci dolduracak] |
| **Dersin Adı ve Kodu** | [öğrenci dolduracak] |
| **Teslim Tarihi** | [öğrenci dolduracak] |
| **Danışman Öğretim Elemanı** | Öğr. Gör. Celal DEMİR |

---

## Proje Özeti

Tedarikçim; alıcı, üretici, toptancı ve yönetici rollerinin bulunduğu bir B2B platformudur. Alıcı bir üretim ya da toptan alım talebi açar; üreticiler ve toptancılar bu talebe birim fiyat, en az adet, teslim süresi, numune ve kalıp maliyeti içeren teklifler verir. Alıcı teklifleri bir tabloda karşılaştırıp birini kabul ettiğinde anlaşma oluşur ve sipariş; kapora, numune, üretim ve teslim adımlarından geçerek izlenir. Platform para tutmaz; kapora doğrudan üreticiye gönderilir, sisteme yalnızca kaydı ve dekontu girilir. Firmalar vergi numarası ve vergi levhasıyla doğrulanır, anlaşmazlıkları yönetici çözer. Bir yapay zekâ yardımcısı serbest metinle yazılmış talebi teknik bir forma çevirir, ürünü parçalara ayırır ve sistemde uygun üretici arar.

Ayrıntılı açıklama için: [PROJE_MAKALESI.md](PROJE_MAKALESI.md)

## Kurulum

Gereksinimler: Node.js 24 ve npm 11 (geliştirmede Node 24.22.0, npm 11.19.1 kullanıldı).

```bash
git clone https://github.com/umaryemre/tedarikcim.git
cd tedarikcim
npm install
npm run dev
```

Uygulama `http://localhost:3000` adresinde açılır.

Diğer komutlar:

```bash
npm run lint    # ESLint denetimi
npm run build   # Üretim derlemesi
```

Ortam değişkenleri (Supabase ve Claude API anahtarları) için `.env.example` dosyası Faz 0'da eklenecek; gerçek `.env` dosyası depoya girmez.

## Klasör Hiyerarşisi

```
tedarikcim/
├── README.md               Proje dosyası: künye, kurulum, yapı (bu dosya)
├── PROJE_MAKALESI.md       Proje makalesi: problem, mimari, hedef kitle, kazanımlar
├── CLAUDE.md               Yapay zekâ oturumları için kısa kural özeti (Faz 0)
├── .cursor/
│   └── rules/              Dört ilke: güvenlik, performans, kullanıcı deneyimi, tasarım
├── .github/
│   └── workflows/          Sürekli entegrasyon: lint, tip denetimi, test, build (Faz 0)
├── docs/
│   ├── PLAN.md             Ana plan: kapsam, teknoloji, çalışma düzeni, fazlar
│   ├── TEKNOLOJILER.md     Kullanılan paketler ve kesin sürümleri (Faz 0)
│   ├── SOZLESME.md         Ortak bağlam: klasör düzeni, adlandırma, sayfa haritası (Faz 0)
│   ├── KOD_HARITASI.md     Dosya ve klasörlerin güncel haritası (her faz sonunda)
│   ├── yol-haritasi/       Faz faz yapılacaklar listeleri (faz-0.md … faz-8.md)
│   └── oturumlar/          Her geliştirme oturumunun özeti
├── public/                 Statik dosyalar (simgeler, görseller)
├── src/
│   └── app/                Next.js App Router sayfaları, düzen ve genel stiller
└── supabase/               Veritabanı yapılandırması ve geçişleri (Faz 0–1)
```

## Dokümantasyon Yapısı

| Belge | Yol | İçerik | Formdaki karşılığı | Durum |
|---|---|---|---|---|
| Proje dosyası | [README.md](README.md) | Künye, özet, kurulum, klasör yapısı, belge listesi | Kapak sayfası, A | Hazır |
| Proje makalesi | [PROJE_MAKALESI.md](PROJE_MAKALESI.md) | Problem tanımı, çözüm mimarisi, hedef kitle, kazanımlar | B | Hazır |
| Ana plan | [docs/PLAN.md](docs/PLAN.md) | Kapsam, teknoloji, çalışma düzeni, fazlar, form eşleşmesi | A, C-a | Hazır |
| Faz yol haritası | [docs/yol-haritasi/](docs/yol-haritasi/) | Her faz için amaç, yapılacaklar, kabul ölçütleri | C-a, C-c | Faz 0'da tamamlanıyor |
| Teknolojiler ve sürümler | `docs/TEKNOLOJILER.md` | Paketlerin kesin sürümleri ve seçilme nedenleri | C-b | Faz 0'da tamamlanıyor |
| Dört ilke | [.cursor/rules/](.cursor/rules/) | Güvenlik, performans, kullanıcı deneyimi, tasarım kuralları | C-d | Faz 0'da tamamlanıyor |
| Ortak sözleşme | `docs/SOZLESME.md` | Klasör düzeni, adlandırma kuralları, sayfa haritası, roller | C-d | Faz 0'da tamamlanıyor |
| Kod haritası | `docs/KOD_HARITASI.md` | Dosya ve klasörlerin kısa haritası | A | Faz 0'da tamamlanıyor |
| Oturum kayıtları | [docs/oturumlar/](docs/oturumlar/) | Her oturumda ne yapıldığı, hangi model, sonuç | D-a | Faz 0'da tamamlanıyor |
| Test raporu | `docs/TEST_RAPORU.md` | Testler, uç durumlar, sonuçlar | D-c | Faz 7 |

## GitHub

Kaynak kod: https://github.com/umaryemre/tedarikcim

Her faz ayrı bir dalda (`faz-N-...`) geliştirilir ve `main` dalına birleştirme isteğiyle (pull request) alınır. Commit mesajları Türkçedir ve `feat:`, `fix:`, `docs:`, `chore:` önekleriyle yazılır.
