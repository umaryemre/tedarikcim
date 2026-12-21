# Faz 14 Oturum Kaydı – Testler ve Uç Durumlar

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5; alt ajan kullanılmadı |
| **Dal** | `faz-14-testler` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek; GitHub Actions sonucu oradadır |

## Yapılanlar

- Playwright kuruldu; `e2e/` altında 8 dosyada 37 test. Dört temel akış, yetkisiz erişim, uç durumlar, klavye ve üç genişlikte ekran denetimi (axe ile).
- Ortak düzenek (`e2e/duzenek.ts`): her test kendi örnek hesabını açıp siler, her testin sonunda tarayıcı konsolu ve başarısız istekler denetlenir.
- Kayıt testi onay bağlantısını yerel posta kutusundan (Mailpit) okur.
- GitHub Actions'a `uctan-uca` işi eklendi: yerel Supabase, üretim derlemesi, testler; başarısızlıkta izler yüklenir.
- Testlerin bulduğu iki kusur kapatıldı: bağlantı koparsa ya da oturum düşerse form hata ekranına düşüp yazılanları kaybettiriyordu (`IslemFormu`, `proxy`).
- Faz 13'ten kalan menü sorunu kapatıldı: telefonda etkin sayfa görünür alana gelir.
- Supabase'e sunucudan ulaşılamama durumu, kapalı porta bakan bir kopyayla el ile denendi.
- Belgeler: `docs/TEST_RAPORU.md` (Bölüm 2), `PROJE_MAKALESI.md`, `README.md`, `docs/SOZLESME.md` (Testler), `docs/KOD_HARITASI.md`, `docs/TEKNOLOJILER.md`.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 499 test geçti (49 dosya); 3'ü bu fazda eklendi (`src/proxy.test.ts`) |
| `npm run test:yetki` | 327 test geçti (17 dosya); veritabanı değişmediği için yeni yetki testi yok, yetkisiz erişim uçtan uca testlerde |
| `npm run test:e2e` | 37 test; üretim derlemesinde arka arkaya üç koşu 37/37 (65–87 sn) |
| Ekranlar | 47 adres × 360, 768, 1280 px: taşma, binme, küçük yazı, başlık sırası, dokunma alanı ve axe ihlali yok |
| Yavaş bağlantı (400 ms, 500 kbit/sn) | Akış 0,8–1,3 sn, ilan formu 1,2–1,3 sn, anlaşmalar 0,6–1,0 sn |

Gerçek kişilerle ve gerçek ekran okuyucuyla denenmedi.

## Kararlar ve varsayımlar

- **Yeni tablo ya da sütun yok;** geçiş eklenmedi. Bu yüzden yeni yetki testi yazılmadı; yetkisiz erişim uçtan uca testlerde denendi.
- **Uçtan uca testler deneme hesaplarını (`demo.*`) kullanmaz.** Giriş sınırı (15 dakikada 10) üç koşuda aşılırdı. Her test `…@e2e.tedarikcim.test` adresinde kendi hesabını açar, sonunda siler.
- **Testler üretim derlemesine karşı çalışır** (3100 portu). Geliştirme sunucusunun konsol ve hız davranışı yayınla aynı değildir. Claude anahtarı verilmez ve sahte sağlayıcı yayında kapalıdır: yapay zekâ "kapalı" haliyle denenir. Hata, zaman aşımı ve iptal birim testlerinde taklit sağlayıcıyla zaten denenir.
- **Supabase'in sunucudan erişilemez hali otomatik test değildir.** Asıl veritabanı kapatılmadan yalnızca ayrı bir kopyayla denenebiliyordu; sonucu raporda. Tarayıcıdan canlı bağlantının kopması otomatik testtir.
- **Next.js'in ön yükleme 404'ü test düzeneğinde ayrılır** (bulgu B4). Yalnızca `next-router-segment-prefetch` ya da `next-router-prefetch` başlıklı isteğin 404'ü ve eşleşen tek konsol satırı ayrılır; başka her 404 testi düşürür.
- **Yerel işçi sayısı 3, CI'da 2.** Dört işçi ve altı kat tekrarda tek `next start` süreci yavaşlayıp zaman aşımı veriyordu (B6).
- **Betiksiz gönderim korundu.** `IslemFormu` iki işlem durumu tutar: betikle gönderim ağ hatasını yakalar, betiksiz form doğrudan sunucu işlemine gider.
- **Erişilebilirlik için `@axe-core/playwright` eklendi;** gerçek ekran okuyucunun yerini tutmaz, raporda böyle yazıldı.
- OrbStack oturum sırasında iki kez kendiliğinden kapandı; `open -ga OrbStack` ile açıldı, Supabase kapsayıcıları kendiliğinden döndü. Veriye dokunulmadı.

## Kalanlar

- **Kullanıcı yapmalı:** projeyi bilmeyen iki kişiyle kullanılabilirlik denemesi (yönerge ve boş sonuç tablosu `docs/TEST_RAPORU.md` içinde); VoiceOver ya da NVDA ile temel akışlar; gerçek telefonda deneme.
- **Faz 16:** canlı adreste yük ölçümü (B6); Faz 13'ten kalan canlı ayarlar.
- Next.js yükseltildiğinde B4 yeniden denetlenmeli.

## Rapor

1. Playwright ile 37 uçtan uca test yazıldı: dört temel akış, yetkisiz erişim, 12 uç durum, klavye ve 47 adresin üç genişlikte (axe dahil) denetimi.
2. Dört akış ve takımın tamamı üretim derlemesinde arka arkaya üç kez 37/37 geçti; her testte tarayıcı konsolu temiz.
3. İki orta bulgu kapatıldı: bağlantı kopunca ya da oturum düşünce form hata ekranına düşüp yazılanları kaybettiriyordu.
4. Faz 13'ten kalan menü sorunu kapatıldı; iki bulgu gerekçesiyle ertelendi (Next.js ön yükleme 404'ü, ekran okuyucu adında boşluk).
5. Yavaş bağlantıda sayfalar 0,6–1,3 sn'de kullanılabilir; yükleniyor iskeleti görünüyor.
6. Supabase ve Claude erişilemezken Türkçe hata ya da "kapalı" hali görünüyor; istisna yok.
7. Lint, typecheck, build geçti; 499 birim, 327 yetki testi geçti. GitHub Actions'a uçtan uca iş eklendi.
8. Yapılamayan: gerçek kişilerle kullanılabilirlik denemesi ve gerçek ekran okuyucu denemesi.
9. Kullanıcı yapmalı: iki kişiyle deneme (yönerge `docs/TEST_RAPORU.md`), VoiceOver/NVDA denemesi, gerçek telefon.
10. Birleştirmeden sonra ana klasörde `npm ci` ve bir kez `npx playwright install chromium`.
