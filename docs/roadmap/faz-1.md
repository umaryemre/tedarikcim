# Faz 1 – Teknik Altyapı

**Dal:** `faz-1-altyapi` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 0

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Klasör düzeni, Adlandırma · `.cursor/rules/` → `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Boş iskeleti geliştirmeye hazır hale getirmek: arayüz bileşenleri, yerel veritabanı, test altyapısı ve her gönderimde çalışan otomatik denetim.

## Yapılacaklar

### Arayüz temeli
- [x] shadcn/ui kurulumu ve temel bileşenler
- [x] Başlangıç sayfasının Türkçe ve sade bir sayfayla değiştirilmesi (`lang="tr"`, başlık, açıklama)
- [x] Ortak boş durum, yükleniyor ve hata bileşenleri

### Yerel ortam
- [x] Supabase yerel yapılandırması (`supabase/config.jsonc`)
- [x] `.env.example`
- [x] Yerel kurulum adımlarının README'ye yazılması

### Test ve otomatik denetim
- [x] Vitest kurulumu ve ilk birim testi
- [x] GitHub Actions: lint, tip denetimi, test, build

### Test ve belge
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-1.md`
- [x] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`package.json`, `src/app/`, `src/components/ui/`, `src/components/ortak/`, `supabase/config.jsonc`, `.env.example`, `.github/workflows/`, `README.md`

## Kabul ölçütleri

- [x] Testler yerelde ve GitHub Actions'ta geçer
- [x] Depoyu yeni indiren biri README'deki adımlarla uygulamayı açabilir
- [x] Yerel Supabase tek komutla başlar
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Veritabanı tabloları (Faz 2), giriş ekranları (Faz 3), herhangi bir iş özelliği, gerçek API anahtarları (Faz 16).

## Dört ilke

**Güvenlik**
- [x] GitHub Actions yalnızca okuma yetkisiyle çalışır
- [x] `.env.example` yalnızca değişken adlarını taşır, gerçek değer içermez

**Performans ve hız**
- [x] Yalnızca kullanılacak shadcn bileşenleri eklenir
- [x] GitHub Actions'ta paket önbelleği açıktır

**Kullanıcı deneyimi**
- [x] Sayfa dili Türkçe olarak tanımlı
- [x] Hata bileşeni ne olduğunu ve ne yapılabileceğini Türkçe yazar

**Ön yüz tasarım kalitesi**
- [x] Renk ve boşluk değişkenleri shadcn kurulumuyla `globals.css` içinde tanımlı
- [x] Bileşenler 360 px genişlikte ve klavyeyle denenir
