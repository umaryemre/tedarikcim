# Teknolojiler ve Sürümler

Formun C-b maddesi. Sürümler 14 Aralık 2026'da denetlendi. Bir paket eklendiğinde ya da yükseltildiğinde bu dosya da güncellenir.

## Çalışma ortamı

| Araç | Sürüm | Neden |
|---|---|---|
| Node.js | 24.22.0 | Uzun süreli desteklenen sürüm; Next.js sunucusunu çalıştırır |
| npm | 11.19.1 | Node ile gelir, ek paket yöneticisi gerekmez |

## Kurulu paketler

Sürümler `package-lock.json` ile sabitlenmiş, yani gerçekte kurulan sürümlerdir.

| Paket | Sürüm | Neden |
|---|---|---|
| `next` | 16.5.0 | Ön yüz ve sunucu tek projede; sunucu bileşenleri sayesinde tarayıcıya az kod gider |
| `react`, `react-dom` | 19.3.1 | Next.js'in arayüz kitaplığı |
| `typescript` | 5.9.3 | Hataları çalıştırmadan önce yakalar; veritabanı türleriyle birlikte çalışır |
| `tailwindcss` | 4.3.3 | Ayrı stil dosyası yazmadan tutarlı boşluk ve renk ölçeği |
| `@tailwindcss/turbopack` | 4.3.3 | Tailwind'i Next.js'in derleyicisine bağlar |
| `eslint` | 10.16.0 | Kod hatalarını ve kötü kalıpları denetler |
| `eslint-config-next` | 16.5.0 | Next.js, React ve erişilebilirlik kuralları; `next` ile aynı sürümde tutulur |
| `@types/node` | 20.19.43 | Node.js tür tanımları |
| `@types/react` | 19.3.3 | React tür tanımları |
| `@types/react-dom` | 19.3.0 | React DOM tür tanımları |

## Eklenecek paketler

Henüz kurulu değildir. Sürüm sütunu, npm'de denetim günündeki güncel sürümdür; kurulan kesin sürüm kurulum sırasında üstteki tabloya taşınır.

| Paket | Güncel sürüm | Ne zaman | Neden |
|---|---|---|---|
| `shadcn` (shadcn/ui) | 4.24.1 | Faz 0 teknik altyapı | Erişilebilir hazır bileşenler; kodu projeye kopyalanır, dışa bağımlılık yaratmaz |
| `vitest` | 5.1.2 | Faz 0 teknik altyapı | Durum makinesi, puanlama, vergi numarası gibi iş kurallarının hızlı birim testi |
| `supabase` (komut satırı) | 3.6.0 | Faz 0 teknik altyapı | Yerel veritabanı, geçişler ve tür üretimi |
| `@supabase/supabase-js` | 2.120.0 | Faz 1 | Veritabanı, kimlik, dosya ve anlık mesaj için tek istemci |
| `@supabase/ssr` | 0.12.7 | Faz 1 | Oturumun Next.js sunucusunda çerezle okunması |
| `zod` | 4.6.7 | Faz 1 | Her form ve sunucu işleminde aynı şemayla girdi kontrolü |
| `@anthropic-ai/sdk` | 1.20.0 | Faz 6 | Claude API'nin resmî istemcisi |
| `@playwright/test` | 1.66.0 | Faz 7 | Kritik akışların gerçek tarayıcıda uçtan uca testi |

## Hizmetler

| Hizmet | Kullanım | Ne zaman | Neden |
|---|---|---|---|
| GitHub | Kaynak kod, dallar, birleştirme istekleri | Faz 0 (kullanılıyor) | Sürüm geçmişi ve inceleme tek yerde |
| Supabase (PostgreSQL, Auth, Storage, Realtime, pgvector) | Veritabanı, kimlik, dosya, anlık mesaj, vektör araması | Faz 1 | Beş işi tek hizmette toplar; satır düzeyi güvenlik (RLS) sunar |
| Claude API | Talep düzenleme (`claude-haiku-5-5`), parça ayırma (`claude-sonnet-5-5`) | Faz 6 | Basit işte ucuz, zor işte güçlü model; model adı `.env` içinden değişir |
| Vercel | Canlı yayın, alan adı, SSL | Faz 8 | Next.js'i ek ayar olmadan yayınlar, sertifikayı otomatik yeniler |

## Sürüm kararları

- **TypeScript 5.9.3:** npm'de 7.0.2 yayında. Proje, iskeletin kurduğu 5 ana sürümünde kalır; ana sürüm yükseltmesi ayrı bir iş olarak, lint ve build denenerek yapılır.
- **Next.js 16.5.0, Tailwind CSS 4.3.3, ESLint 10.16.0:** daha yeni küçük sürümler var (16.5.1, 4.3.5, 10.17.0). Yükseltme, teknik altyapı adımında topluca yapılır.
- **Vektör modeli:** Faz 6'da Türkçe metinlerle ölçülerek seçilecek; şu an karar verilmiş bir model yoktur.
