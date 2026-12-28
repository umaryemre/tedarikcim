# Tedarikçim: Üretici, Toptancı ve Alıcıyı Buluşturan B2B Platform

## Problem Tanımı

Bir ürünü ürettirmek isteyen küçük bir işletme ya da girişimci, işe genellikle doğru üreticiyi bulmakla başlar. Bu arama çoğu zaman tanıdık tavsiyesi, sanayi sitelerinde tek tek gezme, telefon rehberleri ve sosyal medya grupları üzerinden yürür. Bulunan üreticilerden fiyat almak için her birine ayrı ayrı ulaşmak, ürünü her seferinde yeniden anlatmak ve gelen yanıtları elle karşılaştırmak gerekir. Bir üretici birim fiyatı söyler ama kalıp maliyetini belirtmez, bir diğeri en az sipariş adedini yazmaz, üçüncüsü teslim süresini sözlü olarak verir. Sonuçta alıcı, aynı ölçütlere göre yan yana koyamadığı tekliflerle karar vermek zorunda kalır.

Benzer bir sorun toptan alımda da vardır. Perakendeci, aradığı ürünü hangi toptancının hangi adetle ve hangi fiyat kademesiyle sattığını bilmez. Toptancı ise elindeki stoğu yeni alıcılara duyurmak için düzenli bir kanal bulamaz.

Anlaşma yapıldıktan sonra da belirsizlik sürer. Kapora gönderildi mi, üretici aldığını onayladı mı, numune ne durumda, üretime geçildi mi gibi sorular mesaj yazışmaları içinde kaybolur. Bir anlaşmazlık çıktığında taraflar neyin ne zaman konuşulduğunu kanıtlayacak düzenli bir kayda sahip değildir. Ayrıca karşı tarafın gerçekten vergi kaydı olan bir firma olup olmadığını anlamanın kolay bir yolu yoktur; bu da özellikle ilk kez çalışılan firmalarla güven sorununu büyütür.

Ürünü teknik olarak tarif etmek de ayrı bir zorluktur. Alıcı "elektrikli yükselen bir masa istiyorum" diye düşünür; oysa üreticinin teklif verebilmesi için ölçü, malzeme, adet, motor sayısı, taşıma kapasitesi gibi bilgilere ihtiyacı vardır. Böyle bir ürün çoğu zaman tek bir üreticinin değil, metal iskelet, tabla ve elektronik aksam gibi farklı parçaları üreten birkaç firmanın işidir. Alıcının bu ayrımı kendi başına yapması zordur.

## Çözüm Mimarisi

Tedarikçim, bu süreçleri tek bir web uygulamasında toplayan bir B2B platformudur. Talep açmadan teslimata kadar her adım sistemde kayıtlı ve izlenebilir olur.

### Roller

Platformda dört rol vardır: **alıcı** (ürettirmek ya da toptan almak isteyen), **üretici**, **toptancı** ve **yönetici**. Bir hesap birden fazla rol taşıyabilir; örneğin bir firma hem üretici hem toptancı olabilir.

### Modüller

- **Akış:** Kullanıcıların gönderilerini gördüğü ana sayfadır. Üç gönderi türü vardır: üretim talebi, toptan alım talebi ve toptan stok ilanı. Gönderiyi açan kişi onu herkese ya da yalnızca doğrulanmış üretici ve toptancılara gösterebilir. Gönderiler kategoriye göre filtrelenir ve aranır.
- **Toptan stok:** Toptancının ürün kataloğudur. Her ürün için stok adedi, en az sipariş adedi ve adet arttıkça düşen kademeli fiyat girilir.
- **Teklif:** Üretici ya da toptancı bir talebe birim fiyat, en az adet, teslim süresi, numune durumu ve ücreti, kalıp maliyeti ve not içeren bir teklif verir. Teklif ürünün tamamı için ya da yalnızca bir parçası için ("sadece plastik kısmı") verilebilir. Alıcı gelen teklifleri aynı sütunlara sahip bir karşılaştırma tablosunda görür.
- **Anlaşma ve sipariş durumları:** Bir teklif kabul edildiğinde anlaşma oluşur. Sipariş sırasıyla şu durumlardan geçer: anlaşıldı, kapora gönderildi, kapora onaylandı, numune gönderildi, numune onaylandı, üretimde, teslim edildi, tamamlandı. Her aşamada iptal ve itiraz dalları bulunur. Ekranda bir adım çubuğu siparişin nerede olduğunu ve sıradaki adımın kimde olduğunu gösterir.
- **Kapora kaydı:** Platform para tutmaz. Üretici profilinde kapora oranını (%10, %30 ya da %50) belirler. Alıcı kaporayı doğrudan üreticiye gönderir, sisteme "gönderdim" kaydı girer ve dekontu yükler; üretici "aldım" diyerek onaylar.
- **Mesajlaşma:** Teklif ve anlaşma bazında sohbet yapılır, yeni mesaj ve durum değişiklikleri uygulama içi bildirimle duyurulur. Anlaşma yapılmadan önceki mesajlarda telefon numarası ve IBAN maskelenir; böylece taraflar platform dışına erken çıkmaz.
- **Puanlama:** Yalnızca tamamlanmış bir anlaşmadan sonra, iki taraf birbirini puanlar. Üretici kalite, zamanında teslim ve iletişim; alıcı ödeme ve iletişim başlıklarında değerlendirilir. Profilde tamamlanan iş sayısı da görünür.
- **Doğrulama:** Firma vergi numarasını girer; numaranın biçimi ve sağlama basamağı denetlenir. Ardından vergi levhası yüklenir ve yönetici onaylarsa firma "doğrulanmış" rozeti alır. Gerçek bir Gelir İdaresi sorgusu yapılmaz.
- **Anlaşmazlık:** Taraflardan biri itiraz açabilir. Yönetici, anlaşmaya ait yazışmaları ve sipariş geçmişini okuyarak kararını gerekçesiyle yazar.
- **Yönetici paneli:** Doğrulama başvuruları, ilan ve kullanıcı denetimi, itirazlar ve işlem kaydı buradan yönetilir.
- **AI yardımcısı:** Serbest metinle yazılmış bir talebi teknik bir istek formuna çevirir ve eksik bilgileri kullanıcıya sorar. Ürünü parçalara ayırır ve her parça için uygun üreticileri önerir. "Sistemde bunu üreten ya da benzerini satan var mı?" sorusunu yanıtlar ve üreticiye kendi alanına uyan açık talepleri gösterir. Arama ve eşleştirme, veritabanında metin araması ile vektör (anlam) aramasının birleştirilmesiyle yapılır; dil modeli talebi düzenlemek, parçalara ayırmak ve önerinin nedenini yazmak için kullanılır. Yapay zekâ veritabanına yazamaz, yalnızca öneri üretir.

### Teknoloji Katmanları

| Katman | Seçim |
|---|---|
| Uygulama (ön yüz ve sunucu) | Next.js (App Router) ve TypeScript |
| Veritabanı, kimlik, dosya, anlık mesaj | Supabase: PostgreSQL (pgvector ile), Auth, Storage, Realtime |
| Arayüz | Tailwind CSS ve shadcn/ui bileşenleri |
| Girdi doğrulama | Zod |
| Yapay zekâ | Venice API (Claude modelleri) |
| Test | Vitest (iş mantığı) ve Playwright (uçtan uca) |
| Yayın | Vercel ve Supabase |

Yetki kuralları veritabanında satır düzeyi güvenlik (RLS) ile uygulanır; bir kullanıcı arayüzü atlasa bile başkasının verisine erişemez. Vergi levhası ve dekont gibi dosyalar özel depoda tutulur ve yalnızca süreli imzalı bağlantıyla açılır.

### Mimari Şeması

```mermaid
flowchart LR
    K[Kullanıcı tarayıcısı] --> N[Next.js uygulaması<br/>sayfalar ve sunucu işlemleri]
    N -->|Zod ile doğrulanmış istek| S[(Supabase PostgreSQL<br/>RLS kuralları)]
    N --> A[Supabase Auth<br/>giriş ve roller]
    N --> D[Supabase Storage<br/>vergi levhası, dekont]
    S --> R[Supabase Realtime<br/>mesaj ve bildirim]
    R --> K
    N --> AI[AI katmanı<br/>Venice API]
    AI -->|yalnızca öneri| N
    S -->|metin ve vektör araması| N
```

### Test ve Doğrulama

Uygulama dört katmanda denenir:

- **Birim testleri (Vitest, yaklaşık 500 test):** fiyat ve kapora hesabı, sipariş durum geçişleri, telefon ve IBAN maskeleme, vergi numarası, yapay zekâ çıktısının denetimi gibi iş kuralları. Venice API bu testlerde taklit edilir; gerçek çağrı yapılmaz.
- **Yetki testleri (327 test):** gerçek yerel veritabanında her tablo dört rol ve ziyaretçiyle denenir; kimse başkasının kaydına erişemez.
- **Uçtan uca testler (Playwright, 37 test):** dört temel akış gerçek tarayıcıda baştan sona yürütülür: kayıt, e-posta onayı, doğrulama başvurusu ve yönetici onayı; talep, üç firmadan aynı anda teklif, karşılaştırma ve kabul; kapora, numune, üretim, teslim ve puanlama; itiraz ve yönetici kararı. Aynı takım uç durumları da zorlar: düğmeye çift basma, iki sekmede aynı işlem, yarıda kesilen ya da çevrimdışı gönderim, süresi dolmuş oturum, çok uzun ve emojili metin, sıfır ve aşırı büyük sayı, yavaş bağlantı, yapay zekâ anahtarının ve Supabase'in canlı bağlantısının olmaması. Her ekran 360, 768 ve 1280 piksel genişlikte taşma, başlık düzeni, yazı boyutu ve erişilebilirlik (WCAG 2.1 AA) açısından otomatik denetlenir; her testin sonunda tarayıcı konsolunda hata olmadığı doğrulanır.
- **Ölçüm:** Lighthouse ile sayfa hızı ve 10.000 ilanlık veride sorgu süreleri.

Uçtan uca testler iki gerçek kusur buldu ve kapattı: bağlantı koptuğunda ya da oturum düştüğünde form hata ekranına düşüp yazılanları kaybettiriyordu. Artık kullanıcı "Sunucuya ulaşılamadı… yazdıklarınız duruyor" ya da "Oturumunuz kapanmış" iletisini görür ve yazdıkları yerinde kalır. Bulgular ve sonuçlar `docs/TEST_RAPORU.md` dosyasındadır.

## Hedef Kitle

- **Ürettirmek isteyen küçük ve orta ölçekli işletmeler ile girişimciler:** Kendi markasıyla ürün çıkarmak isteyen, ancak üretici ağı olmayan kişiler.
- **Perakendeciler ve toptan alım yapan işletmeler:** Aradığı ürünü uygun adet ve fiyatla bulmak isteyen mağazalar ve çevrim içi satıcılar.
- **Üreticiler:** Fason üretim yapan, yeni müşteriye ulaşmak ve kendi alanına uygun talepleri görmek isteyen atölye ve fabrikalar.
- **Toptancılar:** Stoğunu düzenli bir katalogla duyurmak ve yeni alıcılara satmak isteyen firmalar.
- **Platform yöneticileri:** Firma doğrulamasını, ilan denetimini ve anlaşmazlık çözümünü yürüten kişiler.

## Kazanımlar

- **Karşılaştırılabilir teklifler:** Her teklif aynı alanlarla verildiği için alıcı fiyatı, en az adedi, teslim süresini, numune ve kalıp maliyetini tek tabloda yan yana görür.
- **İzlenebilir sipariş süreci:** Siparişin hangi aşamada olduğu ve sıradaki adımın kimde olduğu her an görülür; kapora ve numune adımları kayıt altındadır.
- **Güven:** Doğrulanmış rozeti, tamamlanmış işe dayalı puanlama ve kayıtlı yazışmalar, ilk kez çalışılan firmalar arasında güven oluşturmaya yardım eder. Anlaşmazlıkta yönetici kayıtlara bakarak karar verir.
- **Parçalı üretim:** Karmaşık bir ürün parçalara ayrılıp her parçaya ayrı teklif alınabildiği için tek bir üreticiye bağlı kalınmaz.
- **Zaman tasarrufu:** Yapay zekâ yardımcısı talebi teknik forma çevirerek eksik bilgi yüzünden yapılan gidiş gelişleri azaltır; üreticiler kendilerine uygun talepleri aramadan görür.
- **Düşük işletme riski:** Platform para tutmadığı için ödeme altyapısı ve bununla gelen yasal yükümlülükler kapsam dışında kalır.
- **Eğitim açısından:** Proje; ilişkisel veri modeli, satır düzeyi güvenlik, durum makinesi, dosya güvenliği, anlık mesajlaşma ve dil modeli entegrasyonu gibi konuları gerçek bir iş akışı üzerinde uygulama imkânı verir. Her faz ayrı bir dalda geliştirilip test edildiği için düzenli bir yazılım geliştirme süreci de deneyimlenir.
