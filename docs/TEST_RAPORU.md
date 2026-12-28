# Test Raporu

Üç bölümdür: güvenlik ve performans denetimi (Faz 13), uçtan uca testler, uç durumlar ve kullanılabilirlik (Faz 14, Bölüm 2), canlıya geçiş provası ve canlı sonuç tablosu (Faz 16, Bölüm 3). Bölüm 1–3'teki denemeler yerel ortamda ve örnek veriyle yapıldı; canlı sonuçlar Bölüm 3'teki tabloya yazılır.

# Bölüm 1 – Güvenlik ve Performans (Faz 13, 21 Aralık 2026)

## Özet

| Konu | Sonuç |
|---|---|
| Bulgular | Kritik 0, yüksek 1, orta 10, düşük 12. Yüksek olan kapatıldı. Ortalardan biri (G11) canlı ayar istediği için Faz 16'ya kaldı |
| `npm audit` | 0 açık |
| Depo geçmişi | 92 commit; Supabase, Anthropic anahtarı, JWT ve özel anahtar kalıbı bulunmadı, tek ortam dosyası `.env.example` |
| Lighthouse (telefon) | Performans 91–100, erişilebilirlik 100 |
| Düzen kayması (CLS) | En kötü ekran 0,926 → 0 |
| En büyük içerik (LCP) | Yavaşlatma gerçekten uygulanınca 1,53–1,58 sn; hesaplamalı kipte 0,91–3,30 sn (aşağıda) |
| En yavaş sorgu, 10.000 ilan | 5.510 → 121 ms |

## Güvenlik

### Yöntem

- Bütün geçişler ve sunucu kodu okundu; iki bağımsız inceleme yapıldı (veritabanı ve uygulama).
- `tests/yetki/rol-matrisi.test.ts`: 24 tablo × dört rol ve ziyaretçi. Her hesap, ilgisi olmayan kaydı okumayı, silmeyi ve değiştirmeyi dener. Tablo listesi veritabanından gelir; sınıflandırılmayan yeni tablo testi düşürür.
- `tests/yetki/denetim.test.ts`: kimlik değiştirerek erişim (teklif, anlaşma, mesaj, dekont), enjeksiyon metinleri ve kapatılan açıklar.
- Tarayıcıda: betik içeren ilan başlığı ve açıklaması, sahte PDF, hız sınırı, dekont, ürün kaldırma, canlı mesaj.

### Bulgular

| # | Önem | Bulgu | Düzeltme | Test |
|---|---|---|---|---|
| G1 | Yüksek | API'ye doğrudan yazılan uzun mesaj, gizleme ifadesini uzunluk ve yetki denetiminden önce çalıştırıyordu: 200 bin karakterde 11,5 sn işlemci. Puan yorumunda da aynısı | Uzunluk en başta denetlenir | denetim: "uzun metinle işlemci tüketme" |
| G2 | Orta | `kapora_gonder()` dekontun yüklendiğini denetlemiyordu (Faz 7'den) | Dosya depoda yoksa kayıt yazılmaz | "dekont" |
| G3 | Orta | Alıcı, teklif geldikten sonra talebin açıklamasını ve parçalarını değiştirip hemen kabul edebiliyordu; firma görmediği koşulla bağlanıyordu | Geçerli bekleyen teklif varken açıklama ve parçalar değişmez | "teklifli talep" |
| G4 | Orta | Firma, kabulden hemen önce kapora oranını yükseltebiliyordu; alıcı oranı görmüyordu | Oran teklife kopyalanır, karşılaştırmada ve onayda görünür | "kapora oranı…" |
| G5 | Orta | Teklif verip geri çekerek alıcıya sınırsız bildirim gönderilebiliyordu | Veritabanında saatte 60 teklif | "teklif verip geri çekerek…" |
| G6 | Orta | Rol ekleyip kaldırarak silinemeyen işlem kaydı şişirilebiliyordu | Saatte 30 değişiklik | "rol değişimiyle…" |
| G7 | Orta | Yetenek metninin uzunluğu ve parça sayısı veritabanında sınırsızdı | 60 karakter; 20 parça, 10 kademe | "en çok 20 parça", "yetenek" |
| G8 | Orta | Profil ve ürün metni sınırsız değiştirilerek vektör kuyruğu tıkanabiliyordu | Uygulamada ve veritabanında hız sınırı | "doğrudan yazmada…" |
| G9 | Orta | "Size uygun" sorgusu pahalıydı ve doğrudan çağrılabiliyordu | 45 kat hızlandı (aşağıda), 30 kayıtla sınırlı | ölçüm: `npm run olc:sorgu` |
| G10 | Orta | Güvenlik başlığı yoktu; site başka sayfaya gömülebilirdi | CSP, HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP | `guvenlik-basliklari.test.ts` |
| G11 | Orta | Bütün girişler Supabase Auth'a sunucunun adresinden gider; biri Auth'un IP sınırını herkes için doldurabilir | **Açık:** canlı projede yapılır (Kalanlar) | – |
| G12 | Düşük | Oturum çerezi `Secure` değildi | https'te `Secure`. `httpOnly` olamaz: canlı bağlantı belirteci tarayıcıda okur | `ortam.test.ts` |
| G13 | Düşük | E-postayı bilen biri, yanlış parolayla sahibinin girişini kilitleyebiliyordu | Sayaç e-posta ve adres birlikte; yalnızca e-posta için saatte 100 | `kimlik/islemler.test.ts` |
| G14 | Düşük | IP sınırı sahte `X-Forwarded-For` ile aşılabiliyordu | Yalnızca Vercel'in yazdığı `x-real-ip` okunur | `hiz-siniri.test.ts` |
| G15 | Düşük | Öneri ucu, boyut başlığı olmayan büyük gövdeyi belleğe alıyordu | Okuma 50.000 baytta kesilir | `oneri.test.ts` |
| G16 | Düşük | Saatte 20 ilan sınırı, ilan silerek aşılabiliyordu | Sayaç satırdan bağımsız | "ilan sınırı…" |
| G17 | Düşük | `firma_ara` başka rolle çağrılınca firma sahibinin gizli rolü anlaşılıyordu | Yalnızca üretici ve toptancı aranır | "gizli rolünü ele vermez" |
| G18 | Düşük | Ürün görseli deposu listelenebiliyordu (kullanıcı kimlikleri, kaldırılmış ürünler) | Yalnızca sahibi listeler; görsel adresle açılır | "görsel deposu listelenemez" |
| G19 | Düşük | Depolara doğrudan sınırsız dosya yüklenebiliyordu | Hesap başına saatte 30 | "saatte en çok 30 dosya" |
| G20 | Düşük | İlan silinince karşı tarafın mesajları da siliniyordu | Yazışılmış ilan silinemez, kapatılır | "yazışılmış ilan silinemez" |
| G21 | Düşük | Kapora ve itiraz tablosuna doğrudan sınırsız satır yazılabiliyordu (siparişi etkilemez) | Saatlik sınır | Aynı tetikleyici, G5 ve G6'da denenir |
| G22 | Düşük | Yönetici tek bir ürünü kaldıramıyordu (Faz 10'dan) | Gerekçeli kaldırma, bildirim, işlem kaydı | "yönetici tek bir ürünü kaldırır" |
| G23 | Düşük | İptal edilen anlaşma ilanın adedini kilitliyordu (Faz 7'den) | Kilit yalnızca süren anlaşmada | "iptal edilen anlaşmadan sonra…" |

### Sağlam bulunanlar

- Başkasının kaydını okuma ya da yazma yolu bulunmadı; RLS bütün tablolarda açık.
- SQL enjeksiyonu: arama metinleri parametredir; altı saldırı metni dört işlevde denendi. Komut enjeksiyonu: `src` içinde süreç çalıştıran kod yoktur.
- XSS: `<img onerror>` ve `<script>` düz metin basıldı, çalışmadı. `dangerouslySetInnerHTML` yok.
- Sahte dosya: içeriği HTML olan `.pdf` uygulamada reddedildi. Açık yönlendirme, hesap varlığı ve günlükte kişisel veri denetlendi; sorun yok.

### Kabul edilen riskler

- **CSP `script-src` içinde `unsafe-inline` vardır.** Sayfa kabukları derlemede üretildiği için istek başına `nonce` kullanılamaz. Başka adresten betik, çerçeve ve form hedefi yine engellenir.
- **Dosya içeriği yalnızca uygulamada denetlenir.** Depoya doğrudan yükleyen kullanıcı PDF adıyla başka içerik koyabilir. Özel depoyu yalnızca ilgili kişiler açar, tür listesi HTML ve SVG'yi almaz.
- **Teklif varken başlık değişebilir** (Faz 6 kararı ve testi). Koşullar açıklamadadır, o sabittir.

### Kararsız test

`kimlik-akisi.test.ts` 125'te bir düşüyordu. Test, sayacın bitişini **bilgisayarın** saatiyle "1 saniye önce" yazıyor, veritabanı ise **kendi** saatiyle karşılaştırıyordu. Docker sanal makinesinin saati bir saniyeden fazla geride kalınca süre dolmamış sayılır. Bu durum veritabanında kurulunca aynı yanlış sonuç alındı; asıl hata anı yakalanmadığı için neden kuvvetle olasıdır, kanıtlanmış değildir. Artık bir saat öncesi yazılır; aynı kalıptaki `puan-itiraz.test.ts` satırı da düzeltildi.

## Performans

### Lighthouse, telefon

Üretim derlemesi, oturum açmış alıcı, örnek veri. Komut: `scripts/lighthouse-olc.mjs`. Önce 3, sonra 5 ölçümün ortancası.

| Ekran | Performans | Erişilebilirlik | CLS |
|---|---|---|---|
| Akış | 94 → 100 | 100 → 100 | 0,149 → 0 |
| İlan ayrıntısı | 76 → 94 | 98 → 100 | 0,926 → 0 |
| Karşılaştırma | 97 → 91 | 100 → 100 | 0,108 → 0 |
| Sipariş | 76 → 93 | 100 → 100 | 0,926 → 0 |

"Önce" ölçümünde tarayıcı önbelleği doluydu; betik sonradan düzeltildi. Bu yüzden önceki performans puanları olduğundan iyidir, karşılaştırmadaki 97 → 91 farkı da buradan gelir. CLS bundan etkilenmez.

LCP iki kipte ölçüldü:

| Ekran | Hesaplanan yavaşlatma (varsayılan) | Gerçekten uygulanan yavaşlatma |
|---|---|---|
| Akış | 0,91 sn | 1,53 sn |
| İlan ayrıntısı | 3,11 sn | 1,54 sn |
| Karşılaştırma | 3,30 sn | 1,58 sn |
| Sipariş | 3,28 sn | 1,55 sn |

**Varsayılan kipte üç ekran 2,5 sn'yi aşar.** Bu kip sayfayı hızlı ağda açar, sonra yavaş ağı hesaplar: belge 55 ms'de biter, ama React akan bölümleri ilk görüntüden 300 ms sonra birlikte gösterir ve o arada inen bütün betikler LCP'den önce sayılır. Ağ ve işlemci gerçekten yavaşlatılınca sınır rahat karşılanır. Ölçüt bu ikinci değere göre işaretlendi; canlı adreste Faz 16'da yeniden ölçülmelidir.

Düzeltmeler:

- **Üst menü** telefonda 3–4 satıra kırılıyor, yer tutucusu tek satır olduğu için sayfayı aşağı itiyordu. Artık iki sabit satırdır; sığmayan bağlantılar yana kaydırılır.
- **Alt alan** yükleme sırasında ekranın altında bekler.
- İlan ayrıntısındaki başlık sırası düzeltildi (erişilebilirlik 98 → 100).

### İstemci kodu

Sayfa başına 358–379 KB (sıkıştırılmış): React ve Next.js, Supabase istemcisi (70 KB, bildirim zili), Zod (31 KB, form denetimi), Radix (16 KB). İki azaltma denendi: zilin bağlantısını tarayıcı boşa çıkınca başlatmak ve onay penceresini açılınca indirmek. Siparişte yedişer ölçümde puan 93/93'e karşı 94/93, ekran başına kod farkı −15 ile +8 KB arasında çıktı. Kazanç ölçülemediği için ikisi de geri alındı.

**Faz 15 karşılaştırması** (aynı betik, `LH_YAVASLATMA=devtools`, 3 ölçümün ortancası, KB): Faz 14 sonu `main` → Faz 15. Akış 380 → 384, ilan ayrıntısı 377 → 382, karşılaştırma 362 → 366, sipariş 359 → 363. Artışın çoğu her sayfaya yüklenen `global-error.tsx` kaynaklıdır (yaklaşık 2 KB; kalan 1–2 KB ortak parçadadır). İlk hali `Button asChild` üzerinden Radix Slot'u her sayfaya taşıyıp ~6 KB ekliyordu; düğme görünümü `button-variants.ts` dosyasına ayrılınca fark ~4 KB'ye indi. Performans 98–100, CLS 0.

### Sorgular, büyük veri

`scripts/buyuk-veri.sql`: 10.041 ilan, 20.060 teklif, 2.001 sipariş, 5.060 ürün, 20.000 bildirim, 8.511 vektör. Süreler API dahildir, 7 tekrarın ortancasıdır.

| Sorgu | Önce (ms) | Sonra (ms) |
|---|---|---|
| **Size uygun, toptancı** | **5.510** | **121** |
| **Size uygun, üretici** | **2.090** | **62** |
| Firma arama (sözcük) | 14 | 7 |
| Akış, doğrulanmış firma ve sayı | 34 | 37 |
| Arama, yaygın sözcük ve sayı | 22 | 25 |
| Arama, seyrek sözcük ve sayı | 7 | 11 |
| Akış, ilk sayfa ve 250 gün eski sayfa | 3 | 3–4 |
| Karşılaştırma, sipariş, listeler, bildirim | 2–3 | 2–4 |

Yavaşlığın nedeni, aranan metnin sözcük vektörünün her istekte satır ve kök başına yeniden hesaplanmasıydı (1.000 satırda 54 ms). Artık saklanan sütundur. Hesap başına bakılan kayıt da 100'den 30'a indi. Arama doğruluğu değişmedi: 53 örnekte doğru firma yine 47 kez ilk beşte. Dizini olmayan yabancı anahtar yoktur. Diğer sorgulardaki birkaç milisaniye ölçüm oynamasıdır.

## Kalanlar

Canlı projede, Faz 16'da yapılmalı:

- **G11:** Supabase'in istemci adresini iletme ayarı açılmalı ya da Auth'un IP başına sınırı ölçülü yükseltilmelidir. Başlığın adı ve ayar, Supabase belgesinden doğrulanmalıdır.
- Auth'ta `require_current_password` açık olmalıdır; yoksa çalınan oturum parolayı değiştirebilir.
- Başlıklar ve LCP canlı adreste yeniden denetlenmelidir. HSTS alt alan adlarını da kapsar.
- Vercel dışında bir barındırma seçilirse `baglantiAdresi()` o hizmetin güvenilir başlığını okumalıdır; yoksa yalnızca hesap başına sınır çalışır.

# Bölüm 2 – Uçtan uca testler ve uç durumlar (Faz 14)

21 Aralık 2026. Testler `e2e/` klasöründedir, `npm run test:e2e` ile çalışır (yerel Supabase açık olmalı). Uygulama üretim derlemesiyle açılır, gerçek Chromium kullanılır. Her test kendi örnek hesaplarını (`…@e2e.tedarikcim.test`) açar ve bitince siler; testler birbirine bağlı değildir, üç işçiyle paralel çalışır. Claude anahtarı verilmez, yapay zekâ kapalı haliyle denenir.

## Özet

| Konu | Sonuç |
|---|---|
| Uçtan uca testler | 37 test, 8 dosya. Üretim derlemesinde arka arkaya üç koşu: 37/37, 37/37, 37/37 (65–87 sn) |
| Tarayıcı konsolu | Her testin sonunda denetlenir: hata, yakalanmamış istisna ve başarısız istek yok (tek gerekçeli istisna B4) |
| Ekranlar | 47 adres × 3 genişlik (360, 768, 1280 px): yatay taşma, ekran dışına çıkan öğe, üst üste binme, küçük yazı, başlık sırası, küçük dokunma alanı ve axe (WCAG 2.1 AA) ihlali yok |
| Bulgular | 6: orta 2, düşük 3, bilgi 1. Dördü kapatıldı, ikisi gerekçesiyle ertelendi |
| Gerçek kişilerle deneme | Yapılmadı; kullanıcı yapmalı. Yönerge ve sonuç tablosu aşağıda |

## Testler: beklenen ve gerçekleşen

| Test | Beklenen | Gerçekleşen | Durum |
|---|---|---|---|
| **Kayıt → doğrulama → onay** (`kayit-dogrulama`) | Formla kayıt; onaysız giriş reddedilir; e-postadaki (Mailpit) bağlantıyla onay; firma ve vergi levhası (PDF) başvurusu; yönetici listeden açıp onaylar; başvuranda "Doğrulanmış" rozeti | Aynı | Geçti |
| **Talep → üç teklif → karşılaştırma → kabul** (`teklif-kabul`) | Alıcı talebi formla açar; üç üretici ayrı oturumlarda aynı anda teklif verir; tablo toplam maliyete göre sıralı, "Teslim süresi" ile sıra değişir; en ucuz kabul edilir, anlaşma açılır, kapora %30 (12.600,00 ₺) | Aynı | Geçti |
| **Anlaşma → kapora → numune → üretim → teslim → puan** (`siparis`) | Dekontlu kapora, kapora onayı, numune gönderme ve onayı, üretim, teslim ve onayı; iki taraf puanlar; yorum firma sayfasında görünür | Aynı | Geçti |
| **İtiraz → yönetici kararı** (`itiraz`) | Boş gönderimde Türkçe alan hatası ve odak; itiraz açılır; karşı taraf yanıtlar; yönetici "Siparişi sürdür" der; sipariş önceki adıma döner, gerekçe taraflarda görünür | Aynı | Geçti |
| Yetkisiz erişim (`yetkisiz-erisim`, 3 test) | Ziyaretçi korunan sayfadan girişe gider; yönetici olmayan beş yönetim sayfasında tablo görmez; taraf olmayan başkasının anlaşmasını, karşılaştırmasını, teklif düzenlemesini ve dekontunu açamaz | Aynı | Geçti |
| Çift basma (2 test) | Kapora ve teklif düğmesine çift basınca tek kayıt | Tek kayıt | Geçti |
| İki sekmede iki teklifi kabul | İkinci sekme pencerede anlaşılır hata alır; tek anlaşma | Aynı | Geçti |
| İki sekmede aynı adım | İkinci sekmede "Sipariş siz bakarken değişti… Sayfayı yenileyin."; tek olay | Aynı | Geçti |
| Süresi dolmuş oturumla form | "Oturumunuz kapanmış…" iletisi; yazılanlar yerinde | İlk denemede hata ekranı, yazılanlar kayboldu (B2) → düzeltildi | Geçti |
| Uzun metin, emoji, Türkçe karakter, sayılar | Başlık 160 karakterde kesilir; adet `0`, `-5`, `99999999999`, `1,5`, `abc` için Türkçe alan hatası ve odak; emojili Türkçe başlık kaydolur; "iğne-iplik ışığı" araması "İĞNE-İPLİK ışığı" ilanını bulur; taşma yok | Aynı | Geçti |
| Teklifte sıfır ve aşırı büyük fiyat, 0 gün | Üçü de alan hatası; teklif yazılmaz | Aynı | Geçti |
| Yarıda kesilen gönderim (dekontlu kapora) | "Sunucuya ulaşılamadı…" iletisi; düğme açık; yeniden gönderince kaydolur | İlk denemede hata ekranı (B1) → düzeltildi | Geçti |
| Çevrimdışı gönderim | Aynı ileti; yazılanlar durur; bağlantı gelince gönderilir | İlk denemede hata ekranı (B1) → düzeltildi | Geçti |
| Yavaş bağlantı | Ölçüm aşağıda; 20 sn altında kullanılabilir | 0,6–1,3 sn | Geçti |
| Yapay zekâ anahtarı yok | İlan formunda "Yapay zekâ önerisi şu anda kapalı…"; öneri ucu 4xx döner, model çağrılmaz | Aynı | Geçti |
| Supabase canlı bağlantısı kurulamaz | Sohbette "Canlı bağlantı kurulamadı…" uyarısı; mesaj yine gönderilir | Aynı | Geçti |
| Klavye (3 test) | Yalnızca Tab, yazma ve Enter ile giriş; karşılaştırmada kabul düğmesine ulaşma, odak çerçevesi; Escape pencereyi kapatır ve odak düğmeye döner; seçenek grubu ok tuşuyla değişir; telefonda menü etkin sayfayı gösterir | Menü maddesi ilk denemede kaldı (B3) → düzeltildi | Geçti |
| Ekran gezintisi (`ekranlar`, 15 test) | Dört rol ve ziyaretçi, 47 adres, üç genişlik | Sorun yok | Geçti |

Yapay zekâ servisinin (28 Aralık 2026'dan beri Venice API) hata, zaman aşımı ve iptal durumları uçtan uca değil, birim testlerinde taklit sağlayıcıyla denenir (`src/lib/ai/oneri.test.ts`); gerçek çağrı yapılmaz.

### Supabase sunucudan erişilemezken

Uygulamanın kopyası, kapalı bir porta bakan Supabase adresiyle açılıp el ile denendi (asıl veritabanı kapatılmadı):

| Sayfa | Görülen |
|---|---|
| `/` | Tanıtım sayfası açılır |
| `/akis`, `/stok`, `/firma/…` | "… yüklenemedi" başlığı, "Bağlantınızı denetleyip yeniden deneyin…" ve "Yeniden dene" |
| `/profil` | Giriş sayfasına yönlenir |
| Giriş formu | "İşlem tamamlanamadı. Biraz sonra yeniden deneyin." |

Yakalanmamış istisna olmadı; teknik ayrıntı gösterilmedi.

## Yavaş bağlantı

Chromium'da 400 ms gecikme, 500 kbit/sn indirme, 250 kbit/sn yükleme (yavaş 3G'ye yakın). Süre, adrese gidişten sayfanın birincil öğesinin görünmesine ve sayfa betiklerinin yüklenmesine kadardır. Üretim derlemesi, üç koşunun aralığı:

| Sayfa | Kullanılabilir olma süresi | Yükleniyor hali |
|---|---|---|
| `/akis` | 0,8–1,3 sn | İskelet göründü |
| `/gonderi/yeni` | 1,2–1,3 sn | İskelet göründü |
| `/anlasmalar` | 0,6–1,0 sn | İskelet göründü |

## Bulgular

| No | Önem | Bulgu | Durum |
|---|---|---|---|
| B1 | Orta | Gönderim isteği koparsa ya da cihaz çevrimdışıysa form hata ekranına ("Bu sayfa yüklenemedi") düşüyor, yazılanlar kayboluyordu | **Kapatıldı.** `IslemFormu` ağ hatasını yakalar, "Sunucuya ulaşılamadı. Bağlantınızı denetleyip yeniden gönderin; yazdıklarınız duruyor." der. Betiksiz gönderim yine doğrudan sunucu işlemine gider |
| B2 | Orta | Oturumu düşmüş kullanıcının form gönderimi `proxy` tarafından girişe yönlendiriliyor, istemci "beklenmeyen yanıt" hatasıyla hata ekranına düşüyordu | **Kapatıldı.** Sunucu işlemi isteği (`next-action` başlıklı POST) yönlendirilmez; işlem oturumu kendisi denetleyip "Oturumunuz kapanmış…" döner. Birim testi: `src/proxy.test.ts` |
| B3 | Düşük | Telefonda menüde etkin sayfa sağda kalınca görünmüyordu (Faz 13 kalanı) | **Kapatıldı.** Etkin bağlantı, yalnızca menü kaydırılarak görünür alana getirilir |
| B4 | Düşük | Girişten ya da kayıttan hemen sonra Next.js, eski sayfanın rota ağacıyla `/akis` parçasını ön yüklemek ister; sunucu önbellekte bulamadığı parçaya 404 döner ve tarayıcı konsola "Failed to load resource … 404" yazar | **Ertelendi, gerekçeli.** Next.js 16'nın parça önbelleğinin tasarımıdır (`app-page-runtime`: "Cache miss … Respond with a 404"); istemci olağan isteğe geçer, kullanıcı bir şey görmez. Test düzeneği yalnızca ön yükleme başlıklı (`next-router-segment-prefetch`, `next-router-prefetch`) isteğin 404'ünü ve eşleşen tek konsol satırını ayırır; başka her 404 hata sayılır. Next.js yükseltmesinde yeniden bakılmalı |
| B5 | Düşük | Karşılaştırmadaki düğmelerin ekran okuyucu adı "Kabul et : Firma" biçimindedir (iki noktadan önce boşluk) | **Ertelendi, gerekçeli.** Okunuş anlaşılır; görünen metin değişmez |
| B6 | Bilgi | Altı kat tekrarlı yük denemesinde (dört işçi, her testte üç-dört tarayıcı oturumu) tek `next start` süreci yavaşladı: ön yüklemeler 15 sn'ye, giriş 17 sn'ye çıktı, iki test zaman aşımına uğradı | **Ertelendi.** Tek süreçli yerel sunucunun sınırıdır; yerel işçi sayısı 3'e indirildi. Canlıda (Vercel) yük ölçümü Faz 16'ya önerilir |

Test yazarken çıkan ve uygulamayla ilgisi olmayan sorunlar (aynı milisaniyede üretilen firma adının çakışması, `test.use` seçeneğinin dizi biçimi) testlerde düzeltildi.

## Ekran halleri

"Boş" hali yeni açılan, kaydı olmayan hesaplarla; "yükleniyor" hali yavaş bağlantı testinde ve ekran gezintisinde (iskelet beklenir); "hata" hali Supabase'e ulaşılamayan kopyada görüldü. Her liste ve ayrıntı sayfasının kendi `error.tsx` ya da ortak hata bileşeni vardır.

| Ekran | Boş | Yükleniyor | Hata |
|---|---|---|---|
| Akış, ilanlarım, size uygun | ✓ | ✓ | ✓ |
| Stok kataloğu, ürünlerim | ✓ | ✓ | ✓ |
| İlan ayrıntısı, teklif karşılaştırma | ✓ ("Henüz teklif gelmedi") | ✓ | ✓ |
| Tekliflerim | ✓ | ✓ | ✓ |
| Anlaşmalarım, sipariş ekranı | ✓ | ✓ | ✓ |
| Mesajlar, sohbet | ✓ | ✓ | ✓ (canlı bağlantı kopuk uyarısı) |
| Bildirimler | ✓ | ✓ | ✓ |
| Firma sayfası | ✓ (puan yok) | ✓ | ✓ |
| Üretici bul | ✓ | ✓ | ✓ |
| Yönetim listeleri | ✓ | ✓ | ✓ |
| Profil, doğrulama | ✓ (firma yok, başvuru yok) | ✓ | Giriş yönlendirmesi |

## Tasarım ve erişilebilirlik denetimi

Her adres üç genişlikte otomatik denetlenir (`e2e/ekranlar.spec.ts`). Denetleyicinin gerçekten yakaladığı, sayfaya bilerek geniş öğe, 11 px yazı, h1'den h4'e atlayan başlık, 20 px yüksekliğinde düğme, alt metinsiz görsel ve etiketsiz alan eklenerek sınandı; altısını da buldu.

| Kural | Denetim | Sonuç |
|---|---|---|
| 360 px'te yatay kaydırma yok | Belge genişliği ve ekran dışına taşan öğe | Yok |
| Üst üste binme | Üst menü ile sayfa başlığı | Yok |
| Yazı en az `text-sm` (14 px) | Metin taşıyan her görünür öğe | Yok |
| Sayfa başına tek `h1`, düzey atlanmaz | Bütün başlıklar | Uygun |
| Dokunma alanı (360 px) | Düğme ve alanların yüksekliği | 40 px altı yok |
| Kontrast, etiket, rol, ad | axe-core, WCAG 2.1 A ve AA | İhlal yok |
| Renk kodu ve keyfi boşluk | Faz 13'teki kod taraması; bu fazda yeni renk ya da boşluk değeri eklenmedi | Uygun |

Görsel olarak da 360 px'te karşılaştırma, akış ve sipariş ekranlarına bakıldı; taşma ya da binme yok.

**Ekran okuyucu:** Gerçek ekran okuyucuyla (VoiceOver, NVDA) denenmedi. Yerine erişilebilirlik ağacı denetlendi: testler öğeleri yalnızca rol ve erişilebilir adla bulur (ör. `radiogroup "Kalite"`, `list "Sipariş adımları"`, `alertdialog "Teklif kabul edilsin mi?"`), axe ihlali yoktur. Gerçek ekran okuyucu denemesi kullanıcı yapmalıdır.

## Gerçek kişilerle kullanılabilirlik denemesi (kullanıcı yapmalı)

Projeyi bilmeyen en az iki kişiyle yapılır; dış kişi gerektirdiği için bu oturumda yapılamadı.

**Hazırlık:** `npm run db:sifirla`, `npm run dev`. Bir kişiye `demo.alici`, diğerine `demo.uretici` hesabı verilir (parola `supabase/seed.sql` başında). Telefon ya da tarayıcıda 360 px.

**Görevler (yardım edilmez, sesli düşünmeleri istenir):**

1. Alıcı: "500 adet logolu bez çanta yaptırmak istiyorsunuz. İlan açın."
2. Üretici: "Akışta bu talebi bulun ve teklif verin: birim fiyat 42 ₺, 20 günde teslim, numune yok."
3. Alıcı: "Gelen teklifleri karşılaştırın ve uygun olanı kabul edin."

**Kaydedilecekler:** göreve başlayıp bitirme süresi, yardım istenen ya da takılınan her an (bulgu olarak), yanlış basılan yer, görevin sonunda "Zor muydu?" sorusuna 1–5 puan.

| Kişi | Görev | Süre | Tamamladı mı | Takıldığı yer | Puan |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |

Takılınan her nokta yukarıdaki bulgu tablosuna eklenir.

# Bölüm 3 – Canlıya Geçiş (Faz 16, 22 Aralık 2026)

Canlı hesap, alan adı ve canlı anahtar bu oturumda yoktu; canlıda çalışacak bütün betik ve denetimler **yerelde prova edildi**. Canlı sonuçlar aşağıdaki tabloya kullanıcı tarafından yazılır ([YAYIN.md](YAYIN.md) 4. bölüm).

## Yerel prova

| Denetim | Nasıl | Sonuç |
|---|---|---|
| Canlı örnek veri | `npm run canli:ornek-veri`, çıktısı yerel veritabanına psql ile | 80 hesap, deneme yöneticisi yok, 80 firmanın hepsi "(Örnek)" ile bitiyor, parola verilenle eşleşiyor; ikinci çalıştırmada aynı sonuç (çift ek yok). Kısa parola ve değişkensiz çalıştırma hata verip durdu |
| Yönetici atama (YAYIN 3.1/7) | Ayrı hesap açılıp rol SQL ile verildi | Yönetici menüsü ve `/yonetim` açıldı |
| `scripts/canli-denetim.sql` | Yerel veritabanında | Yönetici atanmadan önce 10/11 (beklenen "gerçek yönetici yok"), sonra 11/11 `tamam` |
| HTTP duman testi | `npm run canli:duman -- http://localhost:3100 --yerel`, üretim derlemesi, `NEXT_PUBLIC_SITE_URL` ve örnek veri şeridi açık | 17/17 geçti (https ve www denetimi yerelde atlanır; birim testinde taklit sunucuyla denendi) |
| Tarayıcı duman testi | `npm run test:canli`, aynı sunucu, canlı örnek parolası ve prova yöneticisi | 10/10 geçti: dört rol × masaüstü ve 360 px telefon (taşma yok), talep → teklif → kabul → kapora ve dekont yükleme → anlık mesaj (6,7 sn), yapay zekâ "kapalı" dalı. Telefon projesinde veri yazan iki test bilerek atlanır |
| www ve http yönlendirmesi | `src/lib/yetki/kanonik.test.ts`, `src/proxy.test.ts` | www → çıplak alan (ve tersi), http → https, yol ve sorgu korunur; önizleme ve yerel adres yönlenmez; başka alana yönlendirme üretilmez |
| Örnek veri şeridi | 360 ve 1280 px, `/`, `/akis`, `/kvkk` | Yatay taşma 0; 360 px'te 3 satır (77 px), 1280 px'te tek satır |
| Belge bağlantıları | `npm run belge:baglanti` | Depo içi bağlantıların hepsi var (CI'a eklendi) |

## Canlı test sonuçları

Adres: https://tedarikcim.vercel.app. Boş satırlar henüz yapılmadı.

| # | Denetim | Tarih | Sonuç | Not |
|---|---|---|---|---|
| 1 | `canli-denetim.sql` (11 satır) | 28.12.2026 | 11/11 | 20 geçiş yüklü, 1 gerçek yönetici |
| 2 | `npm run canli:duman -- https://tedarikcim.vercel.app` | 28.12.2026 | 20/20 | 0 hata, 0 uyarı |
| 3 | `npm run test:canli` (masaüstü + telefon benzetimi) | 28.12.2026 | 8 geçti, 4 atlandı | Atlananlar: 2 yönetici girişi (hesap yok), telefonda çalışmayan 2 akış. Venice API talep önerisi gerçek anahtarla geldi (1.973 girdi, 181 çıktı token); parça önerisi denenmedi |
| 4 | Gerçek telefon: Android (model, tarayıcı) | | | |
| 5 | Gerçek telefon: iPhone (model, tarayıcı) | | | |
| 6 | Kayıt e-postasının bağlantısı canlı adrese gidiyor | | | |
| 7 | Lighthouse ana sayfa (performans / erişilebilirlik / en iyi uygulama / SEO) | 28.12.2026 | 100 / 100 / 100 / 100 | LCP 0,9 sn, CLS 0 (yeni tasarımdan önce ölçüldü) |
| 8 | Lighthouse `/akis` | 28.12.2026 | 100 / 100 / 100 / 100 | LCP 1,0 sn, CLS 0 (yeni tasarımdan önce ölçüldü) |
| 9 | Lighthouse ilan ayrıntısı | 28.12.2026 | 98 / 100 / 100 / 91 | LCP 2,3 sn, CLS 0 (yeni tasarımdan önce ölçüldü); SEO eksiği (sayfa açıklaması) sonradan eklendi |
| 10 | Geri dönüş provası (Instant Rollback ve geri alma süresi) | | | |
| 11 | İlk yedek alındı | 28.12.2026 | Alındı | Şema ve veri `.canli/` klasöründe; geri yükleme denenmedi |
| 12 | `npm run belge:baglanti -- --dis` | | | |
