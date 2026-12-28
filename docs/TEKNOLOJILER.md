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
| `next` | 16.5.1 | Ön yüz ve sunucu tek projede; sunucu bileşenleri sayesinde tarayıcıya az kod gider |
| `react`, `react-dom` | 19.3.1 | Next.js'in arayüz kitaplığı |
| `typescript` | 5.9.3 | Hataları çalıştırmadan önce yakalar; veritabanı türleriyle birlikte çalışır |
| `tailwindcss` | 4.3.5 | Ayrı stil dosyası yazmadan tutarlı boşluk ve renk ölçeği |
| `@tailwindcss/turbopack` | 4.3.5 | Tailwind'i Next.js'in derleyicisine bağlar |
| `radix-ui` | 1.8.4 | shadcn bileşenlerinin erişilebilir davranış temeli |
| `class-variance-authority` | 0.7.1 | Düğme gibi bileşenlerin türlerini (birincil, ikincil) tek yerde tanımlar |
| `cn` | 0.5.2 | shadcn'in sınıf birleştirme aracı; çakışan Tailwind sınıflarını çözer |
| `lucide-react` | 1.91.0 | Tek simge kütüphanesi; yalnızca kullanılan simge tarayıcıya gider |
| `vitest` | 5.1.2 | Bileşenlerin ve sonraki fazlarda iş kurallarının hızlı birim testi |
| `@supabase/supabase-js` | 2.120.0 | Veritabanı, kimlik ve dosya için tek istemci; yetki testleri ve uygulama kullanır |
| `@supabase/ssr` | 0.12.7 | Oturumun Next.js sunucusunda çerezle okunması ve yenilenmesi |
| `zod` | 4.6.7 | Her form ve sunucu işleminde aynı şemayla girdi kontrolü |
| `openai` | 7.82.1 | Venice API'nin önerdiği OpenAI uyumlu istemci (adresi Venice'e çevrilir): akış, yeniden deneme, hata türleri; yalnızca sunucuda |
| `@huggingface/transformers` | 4.3.2 | Vektör modelini anahtar ve dış servis olmadan sunucuda çalıştırır; `onnxruntime-node` ile gelir |
| `server-only` | 0.0.1 | Yönetim anahtarı kullanan dosya istemci koduna girerse derlemeyi durdurur |
| `supabase` (komut satırı) | 3.6.0 | Yerel veritabanı, geçişler ve tür üretimi |
| `eslint` | 10.17.0 | Kod hatalarını ve kötü kalıpları denetler |
| `@playwright/test` | 1.66.1 | Uçtan uca testler: gerçek tarayıcıda (Chromium) birden çok oturum, ağ kesme, çevrimdışı ve yavaş bağlantı benzetimi; Faz 14 |
| `@axe-core/playwright` | 4.14.1 | Uçtan uca testlerde her ekranın WCAG 2.1 AA denetimi (kontrast, etiket, rol); Faz 14 |
| `eslint-config-next` | 16.5.1 | Next.js, React ve erişilebilirlik kuralları; `next` ile aynı sürümde tutulur |
| `@types/node` | 24.19.5 | Node.js tür tanımları |
| `@types/react` | 19.3.3 | React tür tanımları |
| `@types/react-dom` | 19.3.0 | React DOM tür tanımları |

## Eklenecek paketler

Planlanan paketlerin hepsi kuruldu (son olarak Playwright, Faz 14).

## Hizmetler

| Hizmet | Kullanım | Ne zaman | Neden |
|---|---|---|---|
| GitHub | Kaynak kod, dallar, birleştirme istekleri | Faz 0 (kullanılıyor) | Sürüm geçmişi ve inceleme tek yerde |
| Supabase (PostgreSQL, Auth, Storage, Realtime, pgvector) | Veritabanı, kimlik, dosya, anlık mesaj, vektör araması | Faz 1–2 | Beş işi tek hizmette toplar; satır düzeyi güvenlik (RLS) sunar |
| `pg_cron` (Postgres eklentisi, 1.6.4) | Süresi dolan puanları açan zamanlanmış iş | Faz 9 (kullanılıyor) | Supabase ile gelir; ayrı bir zamanlayıcı servis gerektirmez |
| `embeddinggemma-300m` (Google, ONNX q4, sürümü sabit) | Türkçe metinden 768 boyutlu vektör; `pgvector` 0.8.2 ile saklanır ve aranır | Faz 12 (kullanılıyor) | Altı seçenek arasında Türkçede en iyi ayıran; metin sunucudan çıkmaz, kullanım ücreti yoktur |
| Venice API | Talep düzenleme (`claude-haiku-5-5`), parça ayırma (`claude-sonnet-5-5`) | Faz 11 (kod hazır, anahtar bekliyor) | Basit işte ucuz, zor işte güçlü model; model adı `.env` içinden değişir |
| Vercel | Canlı yayın, alan adı, SSL | Faz 16 | Next.js'i ek ayar olmadan yayınlar, sertifikayı otomatik yeniler |

## Sürüm kararları

- **TypeScript 5.9.3:** npm'de 7.0.2 yayında. Proje, iskeletin kurduğu 5 ana sürümünde kalır; ana sürüm yükseltmesi ayrı bir iş olarak, lint ve build denenerek yapılır.
- **Next.js 16.5.1, Tailwind CSS 4.3.5, ESLint 10.17.0:** küçük sürüm yükseltmesi Faz 1'de yapıldı; lint, test ve build geçti.
- **`@types/node` 24:** çalışma ortamı Node 24 olduğu için 20'den yükseltildi.
- **Playwright yalnızca Chromium ile çalışır:** proje tek tarayıcıda denetlenir; Firefox ve WebKit indirme ve CI süresini üçe katlardı. Tarayıcı `npx playwright install chromium` ile ayrıca kurulur, depoya girmez.
- **Lighthouse 13.9.1 projeye eklenmedi:** yalnızca ölçüm yapılırken `npm install --no-save` ile kurulur; bağımlılık listesini ve CI süresini büyütmez.
- **shadcn/ui paket değildir:** bileşen kodu `src/components/ui/` altına kopyalanır. Yeni bileşen `npx shadcn@latest add <ad>` ile eklenir; ayarları `components.json` içindedir.
- **Supabase'in deneysel yeni yerel yığını** (`SUPABASE_EXPERIMENTAL_STACK_ENABLED`) kullanılmadı; kararlı yığınla devam edilir.
- **Venice API (28 Aralık 2026):** Faz 11'deki `@anthropic-ai/sdk` yerine geçti; kullanıcı kararı. Aynı Claude modelleri Venice üzerinden çağrılır, model kimlikleri değişmedi. Venice bu modelleri "anonymized" sunar: istek hesap bilgisi olmadan Anthropic'e iletilir. Metnin hiç saklanmaması istenirse `AI_*_MODELI` ile "private" sınıfında, şemalı çıktı ve `reasoning_effort` destekleyen bir model seçilir.
- **Vektör modeli:** `onnx-community/embeddinggemma-300m-ONNX`, q4. Ölçüm tablosu [DEGERLENDIRME.md](DEGERLENDIRME.md) içindedir. Yerel model anahtar istemez ve metni dışarı göndermez. Model, Gemma kullanım koşullarıyla dağıtılır. İlk kullanımda Hugging Face'ten indirilir, depoya girmez.
