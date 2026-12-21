# Yayın Planı

Tedarikçim'i canlıya alma adımları, ortam değişkenleri ve geri dönüş yolu. Faz 15'te yerelde hazırlandı; canlı hesap, alan adı ve canlı veritabanı Faz 16'nın işidir. **"Kullanıcı yapar"** yazan adımlar hesap sahibinin elle yapacağı işlerdir; oturumlar canlı hesaba bağlanmaz.

Varsayılan düzen: uygulama **Vercel**'de; veritabanı, kimlik ve dosyalar **Supabase**'in canlı projesinde. Başka barındırma seçilirse 3. bölüm ona göre uyarlanır; uygulama standart `next build` + `next start` ile çalışır.

## 1. Ortam değişkenleri

Tam liste ve açıklamalar `.env.example` dosyasında, denetimi `src/lib/ortam/denetim.ts` içindedir. Uygulama açılırken eksik ya da yanlış değişkeni **adıyla** günlüğe yazar, değeri yazmaz:

```
Ortam değişkenlerinde 1 eksik ya da yanlış değer var; uygulama veritabanına bağlanamaz.
  ✗ SUPABASE_SECRET_KEY tanımlı değil (Supabase gizli anahtarı (sb_secret_…); RLS'yi aşar).
```

| Değişken | Yerel | Canlı | Nereden |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `http://127.0.0.1:54321` | `https://<proje>.supabase.co` | Yerel: `npm run db:durum`. Canlı: Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yerel `sb_publishable_…` | canlı `sb_publishable_…` | Aynı yerler |
| `SUPABASE_SECRET_KEY` | yerel `sb_secret_…` | canlı `sb_secret_…` | Aynı yerler; **yalnızca sunucu** |
| `NEXT_PUBLIC_SITE_URL` | boş (localhost:3000) | `https://<alan-adı>` | Alan adı (Faz 16) |
| `NEXT_PUBLIC_ILETISIM_EPOSTA` | boş | KVKK başvuru adresi | Kullanıcı belirler |
| `ANTHROPIC_API_KEY` | boş (öneriler kapalı) | isteğe bağlı | console.anthropic.com |
| `AI_TALEP_MODELI`, `AI_PARCA_MODELI` | boş | boş ya da model kimliği | Varsayılan `claude-haiku-5-5`, `claude-sonnet-5-5` |
| `AI_GUNLUK_KOTA` | boş (20) | 20 ya da bütçeye göre | — |
| `AI_SAGLAYICI` | `sahte` olabilir | **boş** (yayında yok sayılır) | — |
| `AI_VEKTOR` | boş | `kapali` önerilir (bkz. 7. bölüm) | — |

Kurallar:

- **Yerel ve canlı anahtarlar ayrıdır.** Yerel anahtarlar yalnızca `.env.local` dosyasındadır; canlı anahtarlar yalnızca Vercel panelinde, "Production" ortamındadır. Hiçbiri depoya, sohbete ya da belgeye yazılmaz.
- Önizleme (Preview) ortamına canlı gizli anahtar **girilmez**. Önizleme ya ayrı bir Supabase projesine bağlanır ya da Supabase'siz açılır: tanıtım ve yasal sayfalar çalışır, diğerleri "yüklenemedi" der.
- `NEXT_PUBLIC_` ile başlayan değerler tarayıcıya gider ve derlemede koda yazılır: değişince **yeniden derlenir**. Gizli anahtar asla bu önekle tanımlanmaz; açılış denetimi `sb_secret_` değerini açık değişkende görürse hata yazar.
- Depoda ve geçmişinde gizli anahtar olmadığı `npm run guvenlik:gizli` ile denetlenir; CI her birleştirme isteğinde çalıştırır.

## 2. Yayından önce yerel denetim

Yerel Supabase açıkken:

```bash
npm ci
npm run guvenlik:gizli           # depoda ve geçmişte gizli anahtar yok
npm run lint && npm run typecheck && npm test
npm run test:yetki               # RLS ve yetki
npm run build && npm run start   # http://localhost:3000, üretim derlemesi
npm run test:e2e                 # temel akışlar üretim derlemesinde
```

`npm run start` açılırken günlükte `✗` satırı olmamalıdır; `!` satırları yerelde beklenen uyarılardır (site adresi, iletişim adresi).

## 3. Canlıya alma adımları

### 3.1 Supabase canlı projesi (kullanıcı yapar)

1. supabase.com'da yeni proje açın; bölge olarak Avrupa'yı (ör. Frankfurt) seçin. Veritabanı parolasını parola yöneticisinde saklayın.
2. Yerelden bağlayıp geçişleri yükleyin. **`seed.sql` canlıya yüklenmez** (deneme hesapları ve parolaları içerir):
   ```bash
   npx supabase login
   npx supabase link --project-ref <proje-kimliği>
   npx supabase db push          # yalnızca supabase/migrations/
   ```
3. Database → Extensions: `pg_cron` ve `vector` açık olmalıdır (geçişler açar; hata verirse panelden açın).
4. Authentication → URL Configuration: Site URL `https://<alan-adı>`, Redirect URLs `https://<alan-adı>/**`.
5. Authentication → Emails: "Confirm email" açık; şablonlara `supabase/sablonlar/` içindeki iki dosyanın içeriğini ve `supabase/config.jsonc` içindeki konu satırlarını girin. Gerçek e-posta için SMTP sağlayıcısı tanımlayın; Supabase'in yerleşik gönderimi saatte birkaç e-postayla sınırlıdır.
6. Authentication → Policies: parola en az 8 karakter (yerelle aynı).
7. İlk yönetici: `yonetici` rolünü yalnızca sunucu verebilir. Hesap kayıt olduktan sonra SQL Editor'de:
   ```sql
   insert into kullanici_rolleri (kullanici_id, rol)
   select id, 'yonetici' from auth.users where email = '<yönetici e-postası>';
   ```
8. Yetki denetimi: SQL Editor'de `select * from rls_eksik_tablolar();` ve `select * from askida_eksik_tablolar();` boş dönmelidir.

### 3.2 Vercel (kullanıcı yapar)

1. GitHub deposunu Vercel'e bağlayın; "Framework Preset: Next.js", Node sürümü `.nvmrc` ile aynı.
2. Settings → Environment Variables → **Production**: 1. bölümdeki canlı değerler.
3. Settings → Git: üretim dalı `main`. Birleştirme isteklerinin önizlemesi açık kalabilir (1. bölümdeki önizleme kuralıyla).
4. Alan adını bağlayın (Settings → Domains); `NEXT_PUBLIC_SITE_URL` aynı adres olmalıdır, sonra yeniden dağıtın.
5. İlk dağıtımın "Functions" günlüğünde ortam denetiminin `✗` satırı yazmadığını görün.

### 3.3 Yayın sonrası kısa deneme (kullanıcı yapar, ~10 dakika)

- [ ] `https://<alan-adı>/` açılıyor; bağlantı paylaşıldığında başlık ve görsel çıkıyor (ör. bir mesajlaşma uygulamasına yapıştırın)
- [ ] `/robots.txt` ve `/sitemap.xml` canlı adresi gösteriyor
- [ ] Kayıt → onay e-postası geliyor → giriş
- [ ] Talep açma, ikinci hesapla teklif verme, kabul, kapora kaydı
- [ ] Olmayan bir adres Türkçe 404 gösteriyor
- [ ] `/kvkk` sayfasında iletişim adresi görünüyor
- [ ] Yanıt başlıklarında `Content-Security-Policy` var, `X-Powered-By` yok

## 4. Geri dönüş yolu

**Uygulama (kod) sorunu:** Vercel → Deployments → önceki sağlıklı dağıtım → "Instant Rollback" (ya da "Promote to Production"). Saniyeler sürer, yeniden derleme gerekmez. Sonra hatalı değişikliği `main`'de geri alan (`git revert`) bir birleştirme isteği açılır; `main`'e zorla gönderim yapılmaz.

**Ortam değişkeni hatası:** Vercel'de değeri düzeltip "Redeploy". `NEXT_PUBLIC_` değerleri derlemeye yazıldığı için yeniden derleme şarttır.

**Veritabanı geçişi sorunu:** geçişler yalnızca ileri yönlüdür; geri almak için yeni bir düzeltme geçişi yazılıp `db push` ile yüklenir. Bu yüzden:

- Her geçiş önce yerelde `npm run db:sifirla` ve `npm run test:yetki` ile denenir.
- Canlıya geçiş yüklemeden önce yedek alınır: Database → Backups ya da `npx supabase db dump --linked -f yedek.sql`. Yedek dosyası depoya girmez.
- Veri silen ya da sütun kaldıran değişiklik iki adımda yapılır: önce kod eski sütunu kullanmayı bırakır ve yayına alınır, sonra sütun kaldırılır. Böylece kod geri alınınca veritabanı uyumlu kalır.

**Gizli anahtar sızarsa:** Supabase → Project Settings → API Keys'te anahtarı iptal edip yenisini üretin; Vercel'de güncelleyip yeniden dağıtın. Anthropic anahtarı için console.anthropic.com'da aynısı. Anahtar git geçmişine girdiyse geçmişi yeniden yazmak yetmez; anahtar mutlaka yenilenir.

## 5. Hata ve sayfa davranışı (yerelde denendi)

- Olmayan adres: Türkçe "Sayfa bulunamadı", HTTP 404, "Ana sayfaya dön".
- Sayfa hatası: "Bu sayfa yüklenemedi", "Yeniden dene" ve "Ana sayfaya dön". Yayında Next.js sunucu hatasının iletisini tarayıcıya göndermez; ekranda teknik ayrıntı yoktur (`src/app/hata-sayfalari.test.tsx`).
- Kök düzen hatası (`global-error.tsx`): sade düzeniyle aynı ileti ve iki yol.
- `X-Powered-By` başlığı kapalı; güvenlik başlıkları `src/lib/yetki/guvenlik-basliklari.ts`.

## 6. Kullanıcının yapması gerekenler (özet)

1. Supabase canlı projesi, geçişlerin yüklenmesi, kimlik ayarları, SMTP (3.1).
2. Vercel projesi ve canlı ortam değişkenleri (3.2).
3. Alan adı ve `NEXT_PUBLIC_SITE_URL` (3.2).
4. KVKK başvuru adresi (`NEXT_PUBLIC_ILETISIM_EPOSTA`) ve veri sorumlusunun adı. `/kvkk` ve `/kullanim-kosullari` metinleri taslaktır: yayından önce bir hukukçuya okutulmalı, VERBİS kayıt yükümlülüğü değerlendirilmelidir. Yapay zekâ sağlayıcısına ve yurt dışındaki sunuculara aktarım için açık rıza gerekip gerekmediği bu incelemede netleşir.
5. İsteğe bağlı: Anthropic API anahtarı ve aylık harcama sınırı.
6. Yayın sonrası kısa deneme (3.3).

## 7. Bilinen riskler

- **Benzerlik araması Vercel'de:** yerel vektör modeli yaklaşık 215 MB indirir ve `onnxruntime-node` ister; sunucusuz işlevin boyut ve süre sınırına takılabilir. İlk yayında `AI_VEKTOR=kapali` önerilir; arama sözcüklerle çalışır (`src/lib/ai/vektor.ts`). Vektörler gerekirse `npm run ai:vektor` ayrı bir makinede canlı veritabanına karşı çalıştırılır (Faz 16'da karar).
- **`pg_cron`:** süresi dolan puanları açan iş canlıda çalışmazsa tek taraflı puan gizli kalır; yayından sonra `select * from cron.job;` ile denetlenir.
- **Supabase ücretsiz planı** bir hafta etkinlik olmazsa projeyi duraklatır; sunum öncesi kontrol edilmelidir.
- Lighthouse ve yük ölçümü yalnızca yerelde yapıldı; canlı adreste Faz 16'da tekrarlanır.
