# Kod Haritası

Depoda **bugün bulunan** dosyaların kısa haritası. Her faz sonunda güncellenir. Hedef yapı için [SOZLESME.md](SOZLESME.md) dosyasına bakın.

**Son güncelleme:** Faz 1. Tanıtım sayfası, ortak durum bileşenleri, yerel Supabase ve otomatik denetim hazır; iş özelliği ve veritabanı tablosu henüz yoktur.

## Uygulama

| Dosya | Görev |
|---|---|
| `src/app/layout.tsx` | Kök düzen: Geist yazı tipi, üst ve alt alan, sayfa genişliği, varsayılan başlık |
| `src/app/page.tsx` | Tanıtım sayfası |
| `src/app/error.tsx` | Beklenmeyen hata ekranı, "Yeniden dene" |
| `src/app/not-found.tsx` | 404 ekranı |
| `src/app/globals.css` | Tailwind girişi; renk, köşe ve yazı tipi değişkenleri (yalnızca açık tema) |
| `src/app/favicon.ico` | Site simgesi |
| `src/components/ui/` | shadcn bileşenleri: `button`, `card`, `skeleton` |
| `src/components/ortak/` | `BosDurum`, `HataDurumu`, `Yukleniyor` ve birim testleri |

## Yapılandırma

| Dosya | Görev |
|---|---|
| `package.json`, `package-lock.json` | Komutlar, bağımlılıklar ve kilitli sürümler |
| `next.config.ts` | Next.js ayarları: önbellek bileşenleri, Turbopack ile Tailwind |
| `tsconfig.json` | TypeScript ayarları; `@/*` kısayolu `src/*` klasörünü gösterir |
| `eslint.config.mjs` | Next.js ve TypeScript lint kuralları |
| `components.json` | shadcn ayarları (`npx shadcn@latest add` bunu okur) |
| `vitest.config.mts` | Birim testi ayarları; `src/**/*.test.ts(x)` dosyalarını çalıştırır |
| `supabase/config.jsonc` | Yerel Supabase servisleri ve portları |
| `.env.example` | Ortam değişkeni adları |
| `.nvmrc` | Node sürümü; GitHub Actions da bunu okur |
| `.github/workflows/denetim.yml` | Her birleştirme isteğinde lint, tip denetimi, test, build |
| `.gitignore` | Depoya girmeyenler (`.env`, derleme çıktıları) |

## Belgeler ve kurallar

| Yol | Görev |
|---|---|
| `README.md` | Proje dosyası: künye, kurulum, klasör yapısı |
| `PROJE_MAKALESI.md` | Proje makalesi |
| `CLAUDE.md` | Yapay zekâ oturumları için kısa kural özeti |
| `AGENTS.md` | `next dev` üretir; Next.js belgelerinin yerini gösterir, elle düzenlenmez |
| `docs/roadmap/` | Ana plan ve faz dosyaları |
| `docs/TEKNOLOJILER.md` | Sürümler ve seçim nedenleri |
| `docs/SOZLESME.md` | Adlandırma, roller, tablolar, sayfa haritası |
| `docs/oturumlar/` | Oturum kayıtları |
| `.cursor/rules/` | Dört ilkenin ayrıntılı kuralları |

## Komutlar

| Komut | İş |
|---|---|
| `npm run dev` | Geliştirme sunucusu (`http://localhost:3000`) |
| `npm run lint` | ESLint denetimi |
| `npm run typecheck` | Sayfa türlerini üretir ve TypeScript denetimi yapar |
| `npm test` | Birim testleri (`npm run test:izle` değişiklikte yeniden çalıştırır) |
| `npm run build` | Üretim derlemesi ve tip denetimi |
| `npm run start` | Derlenmiş uygulamayı çalıştırma |
| `npm run db:baslat`, `npm run db:durdur` | Yerel Supabase'i açar, kapatır (veriler korunur) |
| `npm run db:durum` | Yerel adresler ve anahtarlar |
| `npm run db:sifirla` | Yerel veritabanını baştan kurar: geçişler ve örnek veri |
