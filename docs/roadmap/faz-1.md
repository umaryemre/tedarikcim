# Faz 1 – Teknik Altyapı

**Dal:** `faz-1-altyapi` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 0

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Klasör düzeni, Adlandırma · `.cursor/rules/` → `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Boş iskeleti geliştirmeye hazır hale getirmek: arayüz bileşenleri, yerel veritabanı, test altyapısı ve her gönderimde çalışan otomatik denetim.

## Yapılacaklar

### Arayüz temeli
- [ ] shadcn/ui kurulumu ve temel bileşenler
- [ ] Başlangıç sayfasının Türkçe ve sade bir sayfayla değiştirilmesi (`lang="tr"`, başlık, açıklama)
- [ ] Ortak boş durum, yükleniyor ve hata bileşenleri

### Yerel ortam
- [ ] Supabase yerel yapılandırması (`supabase/config.toml`)
- [ ] `.env.example`
- [ ] Yerel kurulum adımlarının README'ye yazılması

### Test ve otomatik denetim
- [ ] Vitest kurulumu ve ilk birim testi
- [ ] GitHub Actions: lint, tip denetimi, test, build

### Test ve belge
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-1.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`package.json`, `src/app/`, `src/components/ui/`, `src/components/ortak/`, `supabase/config.toml`, `.env.example`, `.github/workflows/`, `README.md`

## Kabul ölçütleri

- [ ] Testler yerelde ve GitHub Actions'ta geçer
- [ ] Depoyu yeni indiren biri README'deki adımlarla uygulamayı açabilir
- [ ] Yerel Supabase tek komutla başlar
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Veritabanı tabloları (Faz 2), giriş ekranları (Faz 3), herhangi bir iş özelliği, gerçek API anahtarları (Faz 16).

## Dört ilke

**Güvenlik**
- [ ] GitHub Actions yalnızca okuma yetkisiyle çalışır
- [ ] `.env.example` yalnızca değişken adlarını taşır, gerçek değer içermez

**Performans ve hız**
- [ ] Yalnızca kullanılacak shadcn bileşenleri eklenir
- [ ] GitHub Actions'ta paket önbelleği açıktır

**Kullanıcı deneyimi**
- [ ] Sayfa dili Türkçe olarak tanımlı
- [ ] Hata bileşeni ne olduğunu ve ne yapılabileceğini Türkçe yazar

**Ön yüz tasarım kalitesi**
- [ ] Renk ve boşluk değişkenleri shadcn kurulumuyla `globals.css` içinde tanımlı
- [ ] Bileşenler 360 px genişlikte ve klavyeyle denenir
