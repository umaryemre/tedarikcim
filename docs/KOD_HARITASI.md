# Kod Haritası

Depoda **bugün bulunan** dosyaların kısa haritası. Her faz sonunda güncellenir. Hedef yapı için [SOZLESME.md](SOZLESME.md) dosyasına bakın.

**Son güncelleme:** Faz 2. Veri modeli, RLS, dosya depoları, örnek veri ve yetki testleri hazır; ekranlar henüz yoktur.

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
| `src/lib/etiketler.ts` | Durum ve türlerin Türkçe etiketleri, kısıt adı → Türkçe ileti (`kisitIletisi`) |
| `src/lib/supabase/veritabani.ts` | Veritabanı türleri; `npm run db:tipler` üretir, elle düzenlenmez |

## Veritabanı ve testler

| Dosya | Görev |
|---|---|
| `supabase/migrations/…_turler.sql` | Numaralandırılmış türler, `guncellenme_ayarla` ve `degistirilemez` tetikleyici işlevleri |
| `supabase/migrations/…_kimlik.sql` | `profiller`, `kullanici_rolleri`, `firmalar`, `dogrulama_basvurulari`, `islem_kaydi`; yetki işlevleri ve tetikleyiciler |
| `supabase/migrations/…_ilan.sql` | `kategoriler`, `gonderiler`, `gonderi_parcalari`, `stok_urunleri`, `fiyat_kademeleri` |
| `supabase/migrations/…_is.sql` | `teklifler`, `anlasmalar`, `anlasma_olaylari`, `kapora_kayitlari` |
| `supabase/migrations/…_iletisim.sql` | `sohbetler`, `mesajlar`, `bildirimler`, `puanlar`, `itirazlar` |
| `supabase/migrations/…_depolar.sql` | `vergi-levhalari`, `dekontlar`, `urun-gorselleri` ve depo kuralları |
| `supabase/migrations/…_rls_denetimi.sql` | `rls_eksik_tablolar()` denetim işlevi |
| `supabase/seed.sql` | Örnek veri ve deneme hesapları (tekrar çalıştırılabilir, yalnızca yerel) |
| `tests/yetki/` | Gerçek yerel veritabanına karşı yetki testleri; `yardimci.ts` hesap ve istemci kurar |
| `vitest.yetki.config.mts`, `scripts/yetki-testi.mjs` | Yetki testi ayarı; betik adresleri `supabase status` çıktısından okur |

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
| `.github/workflows/denetim.yml` | Her birleştirme isteğinde lint, tip denetimi, test, build; ayrı işte yerel Supabase açılıp yetki testleri |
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
| `npm run test:yetki` | Yetki testleri (yerel Supabase açık olmalı; atlanmaz, açık değilse hata verir) |
| `npm run db:tipler` | Veritabanı türlerini yeniden üretir |
