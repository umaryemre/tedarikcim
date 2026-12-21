# Faz 15 Oturum Kaydı – Yayına Hazırlık

| | |
|---|---|
| **Tarih** | 22 Aralık 2026 |
| **Model / efor** | Opus 5.5; alt ajan kullanılmadı |
| **Dal** | `faz-15-yayina-hazirlik` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek; GitHub Actions sonucu oradadır |

## Yapılanlar

- **Ortam denetimi:** `src/lib/ortam/denetim.ts` bütün değişkenlerin tek listesi ve Zod'la denetimi. `src/instrumentation.ts` sunucu açılışında eksik ya da yanlış değişkeni adıyla günlüğe yazar (değeri yazmaz). Yer değiştirmiş anahtarı (`sb_secret_` açık değişkende), yayında http Supabase adresini, geçersiz model kimliğini, kotayı ve yayında `AI_SAGLAYICI=sahte`yi yakalar.
- **`.env.example`:** zorunlu / canlıda gerekli / isteğe bağlı diye ayrıldı; yerel ve canlı değerlerin nereden geldiği yazıldı. Yeni iki değişken: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ILETISIM_EPOSTA`.
- **Üst veriler:** site başlığı, açıklaması, `metadataBase`, Open Graph ve Twitter kartı; derlemede üretilen paylaşım görseli (Türkçe karakterler denendi), `icon.svg`, `apple-icon`, `robots.txt`, `sitemap.xml`.
- **Yasal sayfalar:** `/kullanim-kosullari` ve `/kvkk` (KVKK md. 10 başlıkları, md. 11 hakları); alt alanda ve kayıt sayfasında bağlantı. Uygulamanın düzenini kullanır, içerik derlemede hazırlanır.
- **Hata sayfaları:** `error.tsx`'e "Ana sayfaya dön", yeni `global-error.tsx`; 404 zaten Türkçeydi, HTTP 404 döndüğü denendi. Teknik ayrıntı göstermedikleri birim testiyle sabitlendi.
- **Ana sayfa:** eskimiş "geliştirme aşamasında, teklif ve sipariş açılmadı" uyarısı kaldırıldı; tek cümlelik ne-yapar başlığı, iki eylem, üç adım, roller, "para tutmaz" güvencesi.
- **Gizli anahtar taraması:** `scripts/gizli-tara.mjs` (`npm run guvenlik:gizli`) izlenen dosyaları ve bütün geçmişi tarar; CI'a eklendi (`fetch-depth: 0`). 107 commit temiz; geçmişe `.env` olarak yalnızca `.env.example` girmiş. Sahte anahtarı yakaladığı denendi.
- **Yayın planı:** `docs/YAYIN.md` – değişken tablosu (yerel/canlı), yerel denetim, Supabase ve Vercel adımları, yayın sonrası deneme, geri dönüş yolu, kullanıcının yapacakları, riskler.
- **Paket boyutu:** `global-error` her sayfaya yükleniyor ve `Button asChild` üzerinden Radix Slot'u taşıyordu (+6 KB). Düğme görünümü `src/components/ui/button-variants.ts`'e ayrıldı; `button.tsx` aynı adı dışa aktarmaya devam eder, kullanan yer değişmedi.
- Belgeler: `docs/KOD_HARITASI.md`, `docs/SOZLESME.md` (Yayın bölümü, sayfa haritası), `docs/TEST_RAPORU.md` (paket karşılaştırması), `README.md`.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 515 test geçti (52 dosya); 16'sı bu fazda (`denetim.test.ts` 10, `hata-sayfalari.test.tsx` 3, `site.test.ts` 3) |
| `npm run test:yetki` | 327 test geçti (17 dosya); veritabanı değişmedi |
| `npm run test:e2e` | 37/37, üretim derlemesinde iki koşu; yasal sayfalar `ekranlar.spec.ts`'e eklendi (360, 768, 1280 px ve axe) |
| `npm run guvenlik:gizli` | Temiz (izlenen dosyalar + 107 commit) |
| `next start` | Açılışta yalnızca iki beklenen uyarı (site ve iletişim adresi); eksik anahtarla açılınca `✗ SUPABASE_SECRET_KEY tanımlı değil` yazdı |
| Paket (Lighthouse, KB) | `main` 359–380 → dal 363–384; performans 99–100, CLS 0 |
| Tarayıcı | Ana sayfa ve `/kvkk` 360 px (taşma yok, tek h1); 404 1280 px |

## Kararlar ve varsayımlar

- **Eksik değişken uygulamayı durdurmaz, günlüğe yazar.** `supabaseAyarliMi()` ayarsız önizlemede tanıtım sayfasının açılması için vardı; açılışta hata fırlatmak bunu bozardı. Veritabanı isteyen sayfa istek anında yine değişkenin adını söyler (`src/lib/supabase/ortam.ts`). Derlemede ve CI'da (anahtarsız) denetim çalışmaz.
- **Varsayılan barındırma Vercel kabul edildi** (her gönderim zaten önizleme tetikliyor); `docs/YAYIN.md` adımları buna göre, başka barındırmaya uyarlanabilir.
- **Yasal metinler taslaktır.** Veri sorumlusu "Tedarikçim (final projesi)" olarak yazıldı; başvuru adresi `NEXT_PUBLIC_ILETISIM_EPOSTA` ile gelir, yoksa metin "yayına alınırken eklenecek" der. Metinde yalnızca uygulamanın gerçekten yaptığı işler anlatıldı (maskeleme, askı, puanın açılması kodla karşılaştırıldı).
- **Site haritası yalnızca sabit açık sayfaları içerir;** ilan ve firma sayfaları görünürlüğe bağlı olduğu için eklenmedi. Oturum isteyen yollar robots'ta kapalı; `site.test.ts` `KORUNAN_YOLLAR` ile karşılaştırır.
- **Paylaşım görselinin renkleri** `globals.css` paletinin hex karşılıklarıdır; Satori CSS değişkeni ve oklch okumaz.
- `global-error.tsx`'de `<a href="/">` bilerek kullanıldı (sayfa baştan yüklenir); lint kuralı satır içinde kapatıldı.
- Gizli anahtar taraması için gitleaks kurulu değildi; bağımlılık eklemek yerine düzenli ifadeli küçük bir betik yazıldı. Yerel Supabase'in herkese açık deneme JWT'si (`supabase-demo`) gizli sayılmaz. Yeni paket yok; `docs/TEKNOLOJILER.md` değişmedi.
- Lighthouse ölçümü için `lighthouse` paketi Faz 13'teki gibi `--no-save` kuruldu; `package.json` ve kilit dosyası değişmedi. `main`'i ölçmek için geçici bir kopya derlendi ve sonra silindi.
- Bir ara komutta `pkill -f "next start"` geniş kalıpla çalıştırıldı; yalnızca bu oturumun ölçüm sunucuları bekleniyordu, ama başka bir oturumun `next start` süreci açıksa o da kapanmış olabilir.

## Kalanlar

- **Kullanıcı yapmalı:** Supabase canlı projesi ve geçişler, Vercel projesi ve canlı değişkenler, alan adı ve `NEXT_PUBLIC_SITE_URL`, KVKK başvuru adresi ve veri sorumlusu adı, yasal metinlerin hukukçuya okutulması (VERBİS, yurt dışı aktarım için açık rıza), SMTP, yayın sonrası deneme. Ayrıntı `docs/YAYIN.md` 6. bölüm.
- **Faz 16:** benzerlik aramasının Vercel'de çalışması (`AI_VEKTOR=kapali` önerisi), `pg_cron` denetimi, canlı adreste Lighthouse ve yük ölçümü.
- Faz 14'ten kalanlar (gerçek kişilerle ve ekran okuyucuyla deneme) sürüyor.

## Rapor

1. Açılışta ortam denetimi: eksik ya da yanlış değişken adıyla günlüğe yazılır (değer yazılmaz); `.env.example` yerel/canlı diye ayrıldı.
2. Site başlığı, açıklaması, paylaşım görseli, simgeler, `robots.txt` ve site haritası derlemede üretilir.
3. `/kullanim-kosullari` ve `/kvkk` sayfaları; hata sayfalarına "Ana sayfaya dön" ve `global-error.tsx`; teknik ayrıntı göstermedikleri testli.
4. Ana sayfa güncellendi: eskimiş "geliştirme aşamasında" uyarısı kalktı, ne yaptığı tek bakışta okunuyor.
5. `npm run guvenlik:gizli` depo ve 107 commit'lik geçmişi tarar, CI'a eklendi; temiz.
6. `docs/YAYIN.md`: canlıya alma adımları, geri dönüş yolu, kullanıcının yapacakları.
7. Lint, typecheck, build geçti; 515 birim, 327 yetki, 37/37 uçtan uca (üretim derlemesi, iki koşu).
8. Paket: sayfa başına +4 KB (359–380 → 363–384 KB); Radix Slot'un her sayfaya girmesi düzeltildi.
9. Yapılamayan: canlı hesap, alan adı, canlı veritabanı (Faz 16); yasal metinlerin hukuki onayı.
10. Kullanıcı yapmalı: Supabase ve Vercel canlı kurulumu, alan adı, KVKK iletişim adresi, hukukçu okuması (`docs/YAYIN.md` 6. bölüm).
