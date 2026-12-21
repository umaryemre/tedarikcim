# Test Raporu – Güvenlik ve Performans

Faz 13 denetimi, 21 Aralık 2026. Bütün denemeler yerel ortamda ve örnek veriyle yapıldı; canlı ortama bağlanılmadı. Uçtan uca testler Faz 14'te bu dosyaya eklenir.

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
