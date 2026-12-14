# Kod Haritası

Depoda **bugün bulunan** dosyaların kısa haritası. Her faz sonunda güncellenir. Hedef yapı için [SOZLESME.md](SOZLESME.md) dosyasına bakın.

**Son güncelleme:** Faz 0. Uygulama kodu Next.js başlangıç iskeletinden ibarettir; iş özelliği henüz yoktur.

## Uygulama

| Dosya | Görev |
|---|---|
| `src/app/layout.tsx` | Kök düzen: yazı tipleri, sayfa başlığı, genel stil |
| `src/app/page.tsx` | Başlangıç sayfası (iskeletle gelen örnek; değiştirilecek) |
| `src/app/globals.css` | Tailwind girişi, renk ve yazı tipi değişkenleri |
| `src/app/favicon.ico` | Site simgesi |
| `public/*.svg` | İskeletle gelen örnek simgeler |

## Yapılandırma

| Dosya | Görev |
|---|---|
| `package.json`, `package-lock.json` | Komutlar, bağımlılıklar ve kilitli sürümler |
| `next.config.ts` | Next.js ayarları: önbellek bileşenleri, Turbopack ile Tailwind |
| `tsconfig.json` | TypeScript ayarları; `@/*` kısayolu `src/*` klasörünü gösterir |
| `eslint.config.mjs` | Next.js ve TypeScript lint kuralları |
| `.gitignore` | Depoya girmeyenler (`.env`, derleme çıktıları) |

## Belgeler ve kurallar

| Yol | Görev |
|---|---|
| `README.md` | Proje dosyası: künye, kurulum, klasör yapısı |
| `PROJE_MAKALESI.md` | Proje makalesi |
| `CLAUDE.md` | Yapay zekâ oturumları için kısa kural özeti |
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
| `npm run build` | Üretim derlemesi ve tip denetimi |
| `npm run start` | Derlenmiş uygulamayı çalıştırma |
