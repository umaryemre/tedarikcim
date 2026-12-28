# Yayın Planı

Tedarikçim'i canlıya alma adımları, ortam değişkenleri, geri dönüş yolu ve canlıya geçişte sırayla işaretlenecek denetim listesi. Faz 15'te yerelde hazırlandı, Faz 16'da son halini aldı: betikler ve denetimler yerelde prova edildi (bkz. [TEST_RAPORU.md](TEST_RAPORU.md) → "Faz 16"). **"Kullanıcı yapar"** yazan adımlar hesap sahibinin elle yapacağı işlerdir; oturumlar canlı hesaba bağlanmaz, canlı anahtar görmez.

Varsayılan düzen: uygulama **Vercel**'de (`fra1`, Frankfurt); veritabanı, kimlik ve dosyalar **Supabase**'in canlı projesinde (`eu-central-1`, Frankfurt). İkisi aynı bölgededir; sunucu işlevi ile veritabanı arasındaki her sorgu aynı veri merkezinde kalır. Başka barındırma seçilirse 3.2 ona göre uyarlanır; uygulama standart `next build` + `next start` ile çalışır.

## 1. Ortam değişkenleri

Tam liste ve açıklamalar `.env.example` dosyasında, denetimi `src/lib/ortam/denetim.ts` içindedir. Uygulama açılırken eksik ya da yanlış değişkeni **adıyla** günlüğe yazar, değeri yazmaz:

```
Ortam değişkenlerinde 1 eksik ya da yanlış değer var; uygulama veritabanına bağlanamaz.
  ✗ SUPABASE_SECRET_KEY tanımlı değil (Supabase gizli anahtarı (sb_secret_…); RLS'yi aşar).
```

| Değişken | Yerel | Canlı (Vercel → Production) | Nereden |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `http://127.0.0.1:54321` | `https://<proje>.supabase.co` | Yerel: `npm run db:durum`. Canlı: Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yerel `sb_publishable_…` | canlı `sb_publishable_…` | Aynı yerler |
| `SUPABASE_SECRET_KEY` | yerel `sb_secret_…` | canlı `sb_secret_…` | Aynı yerler; **yalnızca sunucu** |
| `NEXT_PUBLIC_SITE_URL` | boş (localhost:3000) | `https://<alan-adı>` | Alan adı; `www` ile ya da onsuz, hangisi seçildiyse |
| `NEXT_PUBLIC_ILETISIM_EPOSTA` | boş | KVKK başvuru adresi | Kullanıcı belirler |
| `NEXT_PUBLIC_ORNEK_VERI` | boş | `1` (tanıtım sürümü) | Her sayfada "Tanıtım sürümü… örnek veridir" şeridi |
| `VENICE_API_KEY` | boş (öneriler ve benzerlik araması kapalı) | isteğe bağlı | venice.ai/settings/api |
| `AI_TALEP_MODELI`, `AI_PARCA_MODELI` | boş | boş ya da model kimliği | Varsayılan `claude-haiku-5-5`, `claude-sonnet-5-5` |
| `AI_GUNLUK_KOTA` | boş (20) | 20 ya da bütçeye göre | — |
| `AI_SAGLAYICI` | `sahte` olabilir | **boş** (yayında yok sayılır) | — |
| `AI_VEKTOR` | boş | boş (`kapali`: yalnızca sözcükle arama) | — |

Kurallar:

- **Yerel ve canlı anahtarlar ayrıdır.** Yerel anahtarlar yalnızca `.env.local` dosyasındadır; canlı anahtarlar yalnızca Vercel ve Supabase panellerindedir. Hiçbiri depoya, sohbete, belgeye ya da yerel dosyaya yazılmaz; canlı anahtarla yerelden uygulama çalıştırılmaz.
- Önizleme (Preview) ortamına canlı gizli anahtar **girilmez**. Önizleme Supabase'siz açılır: tanıtım ve yasal sayfalar çalışır, diğerleri "yüklenemedi" der.
- `NEXT_PUBLIC_` ile başlayan değerler tarayıcıya gider ve derlemede koda yazılır: değişince **yeniden derlenir**. Gizli anahtar asla bu önekle tanımlanmaz; açılış denetimi `sb_secret_` değerini açık değişkende görürse hata yazar.
- Depoda ve geçmişinde gizli anahtar olmadığı `npm run guvenlik:gizli` ile denetlenir; CI her birleştirme isteğinde çalıştırır.

## 2. Yayından önce yerel denetim

Yerel Supabase açıkken:

```bash
npm ci
npm run guvenlik:gizli           # depoda ve geçmişte gizli anahtar yok
npm run belge:baglanti           # README ve belgelerdeki depo içi bağlantılar
npm run lint && npm run typecheck && npm test
npm run test:yetki               # RLS ve yetki
npm run build && npm run start   # http://localhost:3000, üretim derlemesi
npm run test:e2e                 # temel akışlar üretim derlemesinde
```

`npm run start` açılırken günlükte `✗` satırı olmamalıdır; `!` satırları yerelde beklenen uyarılardır (site adresi, iletişim adresi).

## 3. Canlıya alma adımları

### 3.1 Supabase canlı projesi (kullanıcı yapar)

1. supabase.com'da yeni proje: bölge **Central EU (Frankfurt)** (`eu-central-1`). Veritabanı parolasını parola yöneticisinde saklayın.
2. Yerelden bağlayıp geçişleri **sırayla** yükleyin. `supabase/seed.sql` canlıya **yüklenmez** (deneme yöneticisi ve ortak parola içerir); örnek veri 3.3'te ayrı yüklenir:
   ```bash
   npx supabase login
   npx supabase link --project-ref <proje-kimliği>
   npx supabase db push --dry-run --remote   # yüklenecek 20 geçişin listesi
   npx supabase db push --remote             # yalnızca supabase/migrations/, dosya adı sırasıyla
   ```
3. Database → Extensions: `pg_cron` ve `vector` açık olmalıdır (geçişler açar; hata verirse panelden açıp `db push`'u yineleyin).
4. Authentication → URL Configuration: **Site URL** `https://<alan-adı>`, **Redirect URLs** `https://<alan-adı>/**`. Kayıt onayı ve parola sıfırlama e-postalarındaki bağlantılar bu adrese gider; `localhost` kalırsa e-postadaki bağlantı çalışmaz.
5. Authentication → Emails: "Confirm email" açık; şablonlara `supabase/sablonlar/` içindeki iki dosyanın içeriğini ve `supabase/config.jsonc` içindeki konu satırlarını girin. Gerçek e-posta için SMTP sağlayıcısı tanımlayın (Authentication → SMTP Settings); Supabase'in yerleşik gönderimi **yalnızca proje ekibinin adreslerine** gider, saatte 2 iletiyle sınırlıdır ve SMTP olmadan şablonlar değiştirilemez: SMTP yokken dışarıdan kayıt olan kişi hesabını onaylayamaz, deneme için örnek hesaplar kullanılır.
6. Authentication → Policies: parola en az 8 karakter (yerelle aynı); "Leaked password protection" açılabilir.
   **Rate Limits (Faz 13, G11):** bütün girişler Supabase Auth'a Vercel sunucusunun adresinden gider; Auth'un IP başına sınırı herkes için ortak dolabilir. Authentication → Rate Limits'te giriş ve kayıt sınırlarını ölçülü yükseltin (ör. 5 dakikada 30 → 150). Kişi ve istemci IP'si başına asıl sınırı uygulama kendisi tutar (`src/lib/yetki/hiz-siniri.ts`). Supabase istemci adresini iletmeyi destekliyorsa belgesinden doğrulayıp açın.
7. **Yönetici hesabı** (deneme yöneticisi canlıda yoktur): gerçek bir e-postayla sitede kayıt olun, **en az 16 karakterlik, parola yöneticisinde üretilmiş** bir parola kullanın, e-postayı onaylayın. Sonra SQL Editor'de:
   ```sql
   insert into kullanici_rolleri (kullanici_id, rol)
   select id, 'yonetici' from auth.users where email = '<yönetici e-postası>';
   ```
   (Faz 16'da yerelde prova edildi.)
8. `scripts/canli-denetim.sql` dosyasının içeriğini SQL Editor'de çalıştırın: 11 satırın hepsi `tamam` olmalıdır (RLS, askı engeli, 20 geçiş, eklentiler, `pg_cron` işi, deneme yöneticisi yok, gerçek yönetici var, yerel parola yok, örnek firmalar işaretli, özel depolar).

### 3.2 Vercel (kullanıcı yapar)

1. GitHub deposunu Vercel'e bağlayın (Add New → Project → `umaryemre/tedarikcim`); "Framework Preset: Next.js", Node sürümü `.nvmrc` ile aynı (24).
2. Settings → Git: **Production Branch** `main`. `main`'e her birleştirme otomatik yayına çıkar; birleştirme isteklerinin önizlemesi açık kalabilir (1. bölümdeki önizleme kuralıyla).
3. Settings → Functions → **Function Region**: depodaki `vercel.json` bunu `fra1` olarak verir; panelde aynı göründüğünü doğrulayın.
4. Settings → Environment Variables → **Production**: 1. bölümdeki canlı değerler; `NEXT_PUBLIC_` ile başlayanlar **Config**, anahtarlar **Secret** türünde (Vercel tersini kabul etmez); `NEXT_PUBLIC_ORNEK_VERI=1`.
5. Settings → Domains: alan adını ekleyin; Vercel'in verdiği DNS kayıtlarını (çıplak alan için `A`, `www` için `CNAME`) alan adı sağlayıcısına girin. **İki adresi de** ekleyin ve birini (ör. `www`) diğerine "Redirect" (308) olarak ayarlayın. SSL sertifikasını Vercel kendisi alır; Domains sayfasında "Valid Configuration" görünene kadar bekleyin (DNS'e bağlı olarak birkaç dakika–birkaç saat).
6. `NEXT_PUBLIC_SITE_URL` seçilen tek adresle aynı olmalıdır; değiştirdiyseniz yeniden dağıtın. Uygulama da `www`/çıplak ikizinden ve `http`'den gelen isteği bu adrese 308 ile yönlendirir (`src/lib/yetki/kanonik.ts`); Vercel ayarı unutulsa bile tek adres korunur.
7. İlk dağıtımın Logs ekranında ortam denetiminin `✗` satırı yazmadığını görün.

### 3.3 Örnek veri (kullanıcı yapar)

Canlıda tanıtım için örnek firma, talep ve teklif yüklenir. Yerel `seed.sql`'den üç farkla üretilir: **deneme yöneticisi yoktur**, **parola dosyada yazmaz** (çalıştırırken verilir; en az 12 karakter, yerel deneme parolası reddedilir) ve **bütün firma adları "(Örnek)" ile biter**. Hesaplar `…@ornek.tedarikcim.test` adresindedir; bu adrese e-posta gitmez, hesaplar onaylı açılır.

```bash
npx supabase login && npx supabase link --project-ref <proje-kimliği>   # 3.1'de yapıldıysa gerekmez
npm run canli:ornek-yukle      # parolayı ekranda göstermeden sorar, canlıya yükler
```

Önce yerelde denemek için `npm run canli:ornek-yukle -- --yerel` (sonra `npm run db:sifirla`). `npm run canli:ornek-veri` yalnızca psql ile kullanılacak dosyayı yazar.

- Dosya Supabase SQL Editor'de **çalışmaz** (psql değişkeni ister); yanlışlıkla çalıştırılırsa ilk satırda hata verip durur.
- Tekrar çalıştırılabilir: yalnızca örnek alan adındaki hesapları ve onlara bağlı kayıtları silip yeniden kurar; gerçek hesaplara dokunmaz.
- Örnek hesap parolasını (`ORNEK_PAROLA`) parola yöneticisinde saklayın; sunumda gösterilecek tek parola budur. Hesaplar: `demo.alici@…`, `demo.uretici@…`, `demo.toptanci@…` (alan adı yukarıda).
- Yükledikten sonra `scripts/canli-denetim.sql`'i yineleyin.

**Örnek fotoğraflar.** Örnek veri ilk kez ya da yeniden yüklenince ilanlar ve ürünler fotoğrafsız kurulur; hemen ardından çalıştırın:

```bash
npm run ornek:gorsel -- --canli    # bağlı canlı proje; yerelde: --yerel
```

- Yerelde `npm run db:sifirla` sonrasında da `npm run ornek:gorsel -- --yerel` gerekir (depodaki dosyalar da sıfırlanır).
- Gizli anahtar istemez, ekrana yazmaz: `supabase login` ve `link` yapılmışsa Supabase komut satırından okur. Okuyamazsa `CANLI_SUPABASE_URL` ve `CANLI_GIZLI_ANAHTAR` değişkenlerini o terminalde `read -s` ile verin.
- Kayıtlar kimlikle değil, örnek hesap ve başlıkla eşleşir. Tekrar çalıştırılabilir: yerinde duran fotoğrafa ve kullanıcının kendi yüklediğine dokunmaz.
- Fotoğraflar `supabase/ornek-gorseller/`, kaynak ve lisansları [GORSELLER.md](GORSELLER.md) ile sitedeki `/gorsel-kaynaklari` sayfasındadır. `seed.sql`'e yeni ürün ya da ilan eklenirse `liste.json`'a da eklenir; birim testi eksik olanı söyler.

### 3.4 Venice API (isteğe bağlı, kullanıcı yapar)

Anahtar yoksa yapay zekâ önerisi "şu anda kapalı" görünür, ilan elle açılır; bu bir hata değildir. Açmak için:

1. venice.ai/settings/api: yalnızca bu proje için **Inference Only** türünde bir anahtar üretin (adı ör. `tedarikcim-canli`). Hesapta bakiye olmalıdır.
2. Anahtarı oluştururken **harcama sınırı** verin (ör. ayda 10 USD). USD harcamasını tamamen kapatmayın; sınır sıfır olur ve istekler 402 döner. Uygulama ayrıca kullanıcı başına günde 20 öneriyle sınırlar (`AI_GUNLUK_KOTA`).
3. Vercel'de `VENICE_API_KEY` (Production) ve isteğe bağlı model kimlikleri (`AI_TALEP_MODELI`, `AI_PARCA_MODELI`; ör. `claude-sonnet-5-5`); yeniden dağıtın.

**Benzerlik araması aynı anahtarla çalışır.** Geçiş `20261228000019` uygulanmış, Vercel'de `AI_VEKTOR` silinmiş (ya da boş) olmalıdır. Vektörler ilk aramalarda kendiliğinden hesaplanır; "Üretici bul"da birkaç arama yeter.

## 4. Canlıya geçiş denetim listesi

Sırayla işaretlenir; sonuçlar [TEST_RAPORU.md](TEST_RAPORU.md) → "Canlı test sonuçları" tablosuna yazılır.

1. [ ] 2. bölümdeki yerel denetim geçti; `main` CI'da yeşil.
2. [ ] Supabase projesi, geçişler, kimlik ayarları, SMTP (3.1/1–6).
3. [ ] Yönetici hesabı (3.1/7) ve `canli-denetim.sql` 11/11 `tamam` (3.1/8).
4. [ ] Vercel, bölge, değişkenler, alan adı, SSL "Valid Configuration" (3.2).
5. [x] Örnek veri yüklendi, denetim yinelendi (3.3).
6. [ ] **HTTP duman testi:** `npm run canli:duman -- https://<alan-adı>` → `0 hata` (https ve sertifika, http ve www yönlendirmesi, güvenlik başlıkları, açık sayfalar, robots ve site haritası, paylaşım görseli, yazı tipi, Türkçe 404, KVKK adresi, örnek veri şeridi).
7. [ ] **Tarayıcı duman testi** (dört rolle giriş, talep → teklif → kabul → kapora ve dekont yükleme → anlık mesaj, yapay zekâ; masaüstü ve 360 px telefon benzetimi):
   ```bash
   CANLI_ADRES=https://<alan-adı> CANLI_ORNEK_PAROLA=… \
   CANLI_YONETICI_EPOSTA=… CANLI_YONETICI_PAROLA=… npm run test:canli
   ```
   Parolaları komut satırına yazmak yerine o terminal oturumunda `read -s CANLI_ORNEK_PAROLA; export CANLI_ORNEK_PAROLA` ile girin. Test "[Duman testi]" başlıklı bir talep ve anlaşma bırakır; yönetici panelinden kaldırılabilir.
8. [ ] **Gerçek telefonla deneme** (bir Android, bir iPhone; mobil veriyle): ana sayfa ve şerit, kayıt e-postasındaki bağlantının canlı adrese gitmesi, giriş, talep açma (klavye alanı örtmüyor), fotoğraf yükleme, teklif karşılaştırmanın kart görünümü, sohbette mesaj, menünün parmakla kaydırılması, dokunma alanlarında yanlış tıklama olmaması, yazı tipinin ve görsellerin yüklenmesi.
9. [x] **Lighthouse** canlı adreste (telefon ayarı): `npx lighthouse https://<alan-adı>/ --form-factor=mobile --only-categories=performance,accessibility,best-practices,seo --view` ya da pagespeed.web.dev; ana sayfa, `/akis`, bir ilan ayrıntısı. Sonuçlar rapora; yerel ölçümle (performans 99–100, CLS 0) karşılaştırılır.
10. [ ] **Geri dönüş provası** (5. bölüm): Vercel'de bir önceki dağıtıma "Instant Rollback", sitenin açıldığını görme, sonra son dağıtımı yeniden "Promote to Production". Süre ve sonuç rapora.
11. [x] **İlk yedek** (5. bölüm) alındı ve güvenli yerde.
12. [ ] `npm run belge:baglanti -- --dis` → `0 sorun`; README künyesinde canlı adres ve teslim tarihi.
13. [ ] `main`'de `v1.0.0` etiketi (6. bölüm).

## 5. Yedek ve geri dönüş

**Yedek alma:** Supabase ücretsiz planı günlük yedek tutmaz; **canlıya geçişten hemen sonra, her geçiş yüklemesinden önce ve teslimden önce** elle yedek alınır:

```bash
npx supabase db dump --remote -f .canli/yedek-sema-$(date +%Y%m%d).sql
npx supabase db dump --remote --data-only -f .canli/yedek-veri-$(date +%Y%m%d).sql
```

`.canli/` depoya girmez. Yedek kişisel veri içerir; şifreli bir diskte saklanır, paylaşılmaz. Ücretli planda Database → Backups günlük yedekleri gösterir.

**Geri yükleme (yalnızca veri kaybında):** yeni ya da boş bir projeye önce şema, sonra veri dosyası `psql "$CANLI_VERITABANI" -f …` ile yüklenir. Mevcut projenin üzerine yüklenmez.

**Uygulama (kod) sorunu:** Vercel → Deployments → önceki sağlıklı dağıtım → "Instant Rollback". Saniyeler sürer, yeniden derleme gerekmez. Sonra hatalı değişikliği `main`'de geri alan (`git revert`) bir birleştirme isteği açılır; `main`'e zorla gönderim yapılmaz. Geri dönüş otomatik yayını durdurur; düzeltme birleşince Vercel'de "Promote" ile açılır.

**Ortam değişkeni hatası:** Vercel'de değeri düzeltip "Redeploy". `NEXT_PUBLIC_` değerleri derlemeye yazıldığı için yeniden derleme şarttır.

**Veritabanı geçişi sorunu:** geçişler yalnızca ileri yönlüdür; geri almak için yeni bir düzeltme geçişi yazılıp `db push` ile yüklenir. Bu yüzden:

- Her geçiş önce yerelde `npm run db:sifirla` ve `npm run test:yetki` ile denenir.
- Canlıya geçiş yüklemeden önce yedek alınır (yukarıda).
- Veri silen ya da sütun kaldıran değişiklik iki adımda yapılır: önce kod eski sütunu kullanmayı bırakır ve yayına alınır, sonra sütun kaldırılır. Böylece kod geri alınınca veritabanı uyumlu kalır.

**Gizli anahtar sızarsa:** Supabase → Project Settings → API Keys'te anahtarı iptal edip yenisini üretin; Vercel'de güncelleyip yeniden dağıtın. Venice anahtarı için venice.ai/settings/api'de aynısı. Anahtar git geçmişine girdiyse geçmişi yeniden yazmak yetmez; anahtar mutlaka yenilenir.

## 6. Sürüm etiketi

`package.json` sürümü `1.0.0`'dır. Faz 16 birleştirme isteği `main`'e alındıktan ve 4. bölüm tamamlandıktan sonra:

```bash
git switch main && git pull
git tag -a v1.0.0 -m "Tedarikçim 1.0.0: canlı yayın ve teslim"
git push origin v1.0.0
```

İstenirse GitHub → Releases'te bu etiketten bir sürüm notu açılır (canlı adres, teslim tarihi, [TESLIM.md](TESLIM.md) bağlantısı).

## 7. Hata ve sayfa davranışı (yerelde denendi)

- Olmayan adres: Türkçe "Sayfa bulunamadı", HTTP 404, "Ana sayfaya dön".
- Sayfa hatası: "Bu sayfa yüklenemedi", "Yeniden dene" ve "Ana sayfaya dön". Yayında Next.js sunucu hatasının iletisini tarayıcıya göndermez; ekranda teknik ayrıntı yoktur (`src/app/hata-sayfalari.test.tsx`).
- Kök düzen hatası (`global-error.tsx`): sade düzeniyle aynı ileti ve iki yol.
- `X-Powered-By` başlığı kapalı; güvenlik başlıkları `src/lib/yetki/guvenlik-basliklari.ts`.

## 8. Bilinen riskler ve kararlar

- **Benzerlik araması Venice'e bağlıdır.** Firma, ürün ve talep metinleri ile aramalar vektör için Venice'e gider (telefon, e-posta, IBAN ve vergi numarası gizlenerek). Anahtar yoksa, `AI_VEKTOR=kapali` ise ya da Venice 10 saniyede yanıt vermezse arama yalnızca sözcüklerle sürer.
- **`pg_cron`:** süresi dolan puanları açan iş canlıda çalışmazsa tek taraflı puan gizli kalır; `canli-denetim.sql` 5. ve 6. satırları denetler.
- **Supabase ücretsiz planı** bir hafta etkinlik olmazsa projeyi duraklatır; sunumdan bir gün önce siteyi açıp `canli-denetim.sql` çalıştırın, duraklatıldıysa panelden "Restore" edin.
- Yasal metinler taslaktır (Faz 15): yayından önce hukukçuya okutulmalı, VERBİS ve yurt dışına aktarım (Supabase, Vercel, Venice ve arkasındaki model sağlayıcısı Anthropic) için açık rıza gereği değerlendirilmelidir.

## 9. Kullanıcının yapması gerekenler (özet, sırasıyla)

1. Supabase canlı projesi (Frankfurt), geçişler, kimlik ayarları ve yönlendirme adresleri, SMTP (3.1).
2. Yönetici hesabı güçlü parolayla; `canli-denetim.sql` (3.1/7–8).
3. Vercel projesi, GitHub bağlantısı, `fra1`, canlı ortam değişkenleri (3.2).
4. Alan adı, DNS, SSL, `www`/çıplak yönlendirmesi, `NEXT_PUBLIC_SITE_URL` (3.2/5–6).
5. KVKK başvuru adresi (`NEXT_PUBLIC_ILETISIM_EPOSTA`), veri sorumlusunun adı, hukukçu okuması.
6. Örnek veri ve parolası (3.3).
7. İsteğe bağlı: Venice API anahtarı ve **aylık harcama sınırı** (3.4).
8. Duman testleri, gerçek telefon, Lighthouse, geri dönüş provası, ilk yedek (4. bölüm, 6–11).
9. README künyesi (canlı adres, teslim tarihi), `v1.0.0` etiketi (6. bölüm), [TESLIM.md](TESLIM.md) son kontrol.
