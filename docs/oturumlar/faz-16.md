# Faz 16 Oturum Kaydı – Canlı Yayın ve Teslim

| | |
|---|---|
| **Tarih** | 22 Aralık 2026 |
| **Model / efor** | Opus 5.5 / medium; alt ajan kullanılmadı |
| **Dal** | `faz-16-canli` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek; GitHub Actions sonucu oradadır |

## Yapılanlar

Canlı Supabase, Vercel, alan adı ve Claude API anahtarı bu oturumda yoktu (kullanıcı sonra kuracak). Canlıya bağlanmadan yapılabilecek her şey hazırlandı ve **yerelde prova edildi**.

- **Tek adres:** `src/lib/yetki/kanonik.ts` (saf) + `src/proxy.ts`: `NEXT_PUBLIC_SITE_URL` https iken `www`/çıplak ikizinden ve `http`'den gelen istek 308 ile tek adrese gider; yol ve sorgu korunur, önizleme ve yerel adres yönlenmez.
- **Bölge:** `vercel.json` → `fra1`; YAYIN.md Supabase'i `eu-central-1` seçtirir.
- **Örnek veri şeridi:** `NEXT_PUBLIC_ORNEK_VERI=1` iken her sayfanın üstünde "Tanıtım sürümü… örnek veridir; gerçek alışveriş ya da ödeme yapılmaz." Ortam denetimine ve `.env.example`'a eklendi.
- **Canlı örnek veri:** `npm run canli:ornek-veri` `seed.sql`'den `.canli/ornek-veri.sql` üretir: deneme yöneticisi yok, parola psql değişkeninden (en az 12 karakter, yerel parola reddedilir), firma adları "(Örnek)". Seed değişirse üreteç hata verir.
- **Canlı denetim:** `scripts/canli-denetim.sql` (salt okunur, 11 satır: RLS, askı, 18 geçiş, eklentiler, `pg_cron` işi ve son çalışması, deneme yöneticisi yok, gerçek yönetici var, yerel parola yok, örnek firmalar işaretli, özel depolar).
- **Duman testleri:** `npm run canli:duman -- <adres>` (HTTP: https, yönlendirmeler, başlıklar, açık sayfalar, robots, site haritası, paylaşım görseli, yazı tipi, Türkçe 404, KVKK adresi, şerit); `npm run test:canli` (`e2e-canli/`, tarayıcı: dört rolle giriş masaüstü ve 360 px, talep → teklif → kabul → kapora ve dekont yükleme → anlık mesaj, yapay zekâ çalışıyor ya da "kapalı").
- **Belge bağlantıları:** `npm run belge:baglanti` (CI'a eklendi), `--dis` ile dış adresler.
- **Belgeler:** `docs/YAYIN.md` son hali (adımlar, örnek veri, Claude aylık harcama sınırı, G11 Auth sınırı, 13 maddelik canlıya geçiş listesi, yedek ve geri dönüş, `v1.0.0` etiketi, sırayla kullanıcı işleri); yeni `docs/TESLIM.md` (form A–F), `docs/SUNUM.md` (tanıtım akışı, olası sorular); `docs/TEST_RAPORU.md` Bölüm 3 (prova sonuçları, boş canlı sonuç tablosu); README, KOD_HARITASI, SOZLESME. `package.json` sürümü `1.0.0`.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 536 test geçti (55 dosya); 21'i bu fazda |
| `npm run test:yetki` | 327 test geçti (17 dosya); veritabanı değişmedi |
| `npm run test:e2e` | 37/37, üretim derlemesi |
| `npm run guvenlik:gizli`, `belge:baglanti` | Temiz (112 commit); bağlantıların hepsi var |
| Canlı örnek veri, yerel veritabanında | 80 hesap, yönetici yok, 80/80 "(Örnek)", parola eşleşti, ikinci çalıştırma aynı; kısa parola ve değişkensiz çalıştırma durdu. Sonra `db:sifirla` ile yerel örnek veri geri kuruldu |
| `canli-denetim.sql` | 10/11 → prova yöneticisi SQL ile atanınca 11/11 |
| `canli:duman --yerel` | 17/17 (ilk koşuda yazı tipi denetimi yanlış yerde arıyordu, düzeltildi) |
| `test:canli`, yerel üretim derlemesi | 10/10 (telefonda veri yazan 2 test bilerek atlanır) |
| Ekran | Şerit 360 px'te 3 satır, 1280 px'te 1 satır; `/`, `/akis`, `/kvkk` yatay taşma 0 |

## Kararlar ve varsayımlar

- **Yeni tablo ya da sütun yok;** bu yüzden yetki testi eklenmedi. Yönlendirme ve şerit birim testiyle sabitlendi.
- **www/http yönlendirmesi uygulamada da var.** Vercel panelindeki "Redirect" ayarı asıl yoldur; uygulamadaki, ayar unutulursa ya da başka barındırmada tek adresi korur. Yalnızca site adresi https iken çalışır; `*.vercel.app` önizlemeleri etkilenmez.
- **Şerit varsayılan kapalı;** yerelde ve testlerde görünmez, canlıda `NEXT_PUBLIC_ORNEK_VERI=1` ile açılır. Değeri yalnızca `1` kabul eder.
- **Canlı örnek veri yerel seed'den metin dönüşümüyle üretilir,** ayrı bir seed tutulmaz (iki dosyanın ayrışmasını önlemek için). Parola dosyaya yazılmaz; SQL Editor'de değil psql ile çalışır. Örnek hesap e-postaları `.test` alanında kalır (e-posta gitmez, hesaplar onaylı açılır).
- **Benzerlik araması canlıda kapalı (`AI_VEKTOR=kapali`):** Faz 15'te açık bırakılan karar verildi; model boyutu sunucusuz işleve sığmaz.
- **Teslim formunun A–F adları** yalnızca ana planın eşleşme tablosundan (dar bir aramayla) alındı; plan dosyasının geri kalanı okunmadı.
- `v1.0.0` etiketi birleştirmeden sonra `main`'e atılmalı; dal birleşmeden etiket atılmadı.
- Chrome eklentisi bu makinedeki sunucuya bağlanamadı (bağlantı reddedildi); ekran denetimi aynı ölçütlerle Playwright Chromium'da yapıldı.
- Prova yöneticisi (`yonetici.prova@tedarikcim.test`) ve canlı örnek veri yerel veritabanına yüklenip `db:sifirla` ile silindi; yerel Supabase açık bırakıldı.
- Yeni paket yok; `docs/TEKNOLOJILER.md` değişmedi.

## Kalanlar (kullanıcı yapmalı, sırasıyla)

1. Supabase canlı projesi (Frankfurt), `db push`, kimlik yönlendirme adresleri, SMTP, Auth hız sınırı (YAYIN 3.1).
2. Gerçek yönetici hesabı güçlü parolayla, SQL ile rol; `canli-denetim.sql` 11/11.
3. Vercel projesi, GitHub bağlantısı, `main`'den otomatik yayın, canlı değişkenler (YAYIN 3.2).
4. Alan adı, DNS, SSL, `www`/`http` → tek adres, `NEXT_PUBLIC_SITE_URL`.
5. KVKK adresi ve veri sorumlusu; yasal metinlerin hukukçu okuması.
6. Canlı örnek veri ve parolası (YAYIN 3.3).
7. İsteğe bağlı Claude API anahtarı ve aylık harcama sınırı (YAYIN 3.4).
8. Canlı duman testleri, gerçek telefonla deneme, canlı Lighthouse, geri dönüş provası, ilk yedek; sonuçlar TEST_RAPORU Bölüm 3'e.
9. README künyesine canlı adres ve teslim tarihi; `npm run belge:baglanti -- --dis`; `v1.0.0` etiketi; TESLIM.md son kontrol.

Bu yüzden faz dosyasında canlı ortam isteyen kutular işaretlenmedi.

## Rapor

1. Canlıya bağlanmadan yapılabilecek her şey hazır ve yerelde prova edildi; canlı kurulum kullanıcıda.
2. www/http → tek adres yönlendirmesi (308), Vercel bölgesi `fra1`, her sayfada "Tanıtım sürümü / örnek veri" şeridi.
3. `canli:ornek-veri`: yöneticisiz, parolası dosyada olmayan, "(Örnek)" adlı canlı veri; yerelde yüklenip doğrulandı.
4. `canli-denetim.sql` (11 madde), `canli:duman` (HTTP, 17/17), `test:canli` (dört rol + talep→teklif→kabul→kapora/dekont→mesaj + yapay zekâ, 10/10).
5. Belgeler: YAYIN.md son hali (13 maddelik geçiş listesi, yedek, geri dönüş, v1.0.0), TESLIM.md (A–F), SUNUM.md, TEST_RAPORU Bölüm 3.
6. Lint, typecheck, build geçti; 536 birim, 327 yetki, 37/37 uçtan uca; gizli anahtar taraması ve bağlantı denetimi temiz.
7. Yapılamayan: canlı site, SSL, canlı duman testi, gerçek telefon, canlı Lighthouse, geri dönüş provası (canlı ortam yok).
8. Kullanıcı yapmalı (sırasıyla): Supabase → yönetici ve denetim → Vercel → alan adı ve SSL → KVKK adresi.
9. Sonra: örnek veri → isteğe bağlı Claude anahtarı ve aylık sınır → duman testleri, telefon, Lighthouse, geri dönüş, yedek.
10. En son: README künyesi (canlı adres, teslim tarihi), `v1.0.0` etiketi, TESLIM.md son kontrol (YAYIN.md 9. bölüm).
