# Faz 0 – Kurulum

**Dal:** `faz-0-kurulum` · **Model / efor:** Opus / medium · **Önkoşul:** yok

## Amaç

Projenin temelini atmak: depo, çalışan boş uygulama, proje dosyası, makale, yol haritası ve bütün fazlarda uyulacak kurallar. Sonraki her oturum keşif yapmadan bu belgelerden başlar.

## Yapılacaklar

### Depo ve iskelet
- [x] GitHub deposunun açılması ve `main` dalı
- [x] Next.js iskeleti: App Router, TypeScript, Tailwind CSS, ESLint, `src/` düzeni
- [x] `.gitignore`: `node_modules`, derleme çıktıları ve `.env` dosyaları dışarıda
- [x] `faz-0-kurulum` dalı ve birleştirme isteğinin açılması

### Proje dosyası ve makale (form A ve B)
- [x] `README.md`: kapak künyesi, özet, kurulum, klasör hiyerarşisi, belge tablosu, GitHub bağlantısı
- [x] `PROJE_MAKALESI.md`: problem, çözüm mimarisi, hedef kitle, kazanımlar
- [ ] Künyedeki öğrenci bilgilerinin öğrenci tarafından doldurulması

### Yol haritası (form C)
- [x] Ana plan: `docs/plan/PLAN.md`
- [x] Faz faz yapılacaklar listesi: `docs/plan/faz-0.md` … `faz-8.md`
- [x] Teknolojiler ve kesin sürümler: `docs/TEKNOLOJILER.md`
- [x] Dört ilke: `.cursor/rules/` altında dört kural dosyası ve `CLAUDE.md`
- [x] GitHub düzeni: faz başına dal ve birleştirme isteği, Türkçe ve önekli commit mesajları

### Ortak bağlam
- [x] `docs/SOZLESME.md`: klasör düzeni, adlandırma, roller, tablolar, sayfa haritası
- [x] `docs/KOD_HARITASI.md`: bugünkü dosyaların haritası
- [x] `docs/oturumlar/faz-0.md`: oturum kaydı

### Teknik altyapı (Faz 1'den önce tamamlanacak)
- [ ] shadcn/ui kurulumu ve temel bileşenler
- [ ] Başlangıç sayfasının Türkçe ve sade bir sayfayla değiştirilmesi (`lang="tr"`, başlık, açıklama)
- [ ] Supabase yerel yapılandırması (`supabase/config.toml`)
- [ ] `.env.example`
- [ ] Vitest kurulumu ve ilk birim testi
- [ ] GitHub Actions: lint, tip denetimi, test, build

## Dokunulacak alanlar

`README.md`, `PROJE_MAKALESI.md`, `CLAUDE.md`, `docs/`, `.cursor/rules/`; teknik altyapıda `package.json`, `src/app/`, `src/components/ui/`, `supabase/`, `.github/workflows/`

## Kabul ölçütleri

- [x] Boş uygulama yerelde derlenir; `npm run lint` ve `npm run build` hatasız geçer
- [x] README'deki klasör hiyerarşisi depodaki dosyalarla birebir aynıdır
- [x] Her fazın kendi dosyası, kabul ölçütleri ve dört ilke bölümü vardır
- [x] Belgeler GitHub'dadır
- [ ] Testler yerelde ve GitHub Actions'ta geçer

## Kapsam dışı

Veritabanı tabloları ve giriş ekranları (Faz 1), herhangi bir iş özelliği, canlı yayın, alan adı ve gerçek API anahtarları (Faz 8).

## Dört ilke

**Güvenlik**
- [x] `.env` dosyaları `.gitignore` içinde; depoda gizli anahtar yok
- [x] Güvenlik kuralları ilk tablodan önce yazılı
- [ ] GitHub Actions yalnızca okuma yetkisiyle çalışır

**Performans ve hız**
- [x] Sunucu bileşenleri varsayılan; Next.js önbellek bileşenleri (`cacheComponents`) açık
- [x] Yalnızca kullanılan paketler kurulu

**Kullanıcı deneyimi**
- [x] Ekran halleri, form hataları ve telefon genişliği için kurallar yazılı
- [ ] Sayfa dili Türkçe olarak tanımlı

**Ön yüz tasarım kalitesi**
- [x] Palet, yazı ölçeği, boşluk ve erişilebilirlik kuralları yazılı
- [ ] Renk ve boşluk değişkenleri shadcn kurulumuyla `globals.css` içinde tanımlı
