# Öneri Değerlendirmesi

Firma aramasının Türkçe örnek taleplerle ölçümü (Faz 12, 21 Aralık 2026). Talepler `tests/degerlendirme/ornek-talepler.json` dosyasındadır; firmalar örnek veridir (`supabase/seed.sql`). Yeniden ölçmek için: `npm run db:sifirla`, `npm run ai:vektor`, `npm run ai:olc`.

## Vektör modelinin seçimi

30 karşılığı olan ve 12 karşılığı olmayan talep, 50 üreticinin tanıtımında arandı. Yalnızca vektör benzerliği kullanıldı. "Ayırma", en iyi eşikte kabul edilen doğru eşleşme ve elenen ilgisiz talep oranıdır.

| Model | Boyut | İlk sırada | İlk beşte | Ayırma | Sorgu |
|---|---|---|---|---|---|
| **`embeddinggemma-300m`, q4 (seçilen)** | 193 MB | 25/30 | 29/30 | %93 / %100 | 10 ms |
| `embeddinggemma-300m`, q8 | 305 MB | 26/30 | 30/30 | %87 / %100 | 50 ms |
| `multilingual-e5-base`, q8 | 288 MB | 21/30 | 29/30 | %80 / %83 | 6 ms |
| `multilingual-e5-small`, q8 | 145 MB | 22/30 | 27/30 | %70 / %100 | 3 ms |
| `paraphrase-multilingual-MiniLM-L12-v2`, q8 | 145 MB | 15/30 | 25/30 | %50 / %100 | 2 ms |
| `gte-small`, q8 | 33 MB | 11/30 | 19/30 | %40 / %83 | 3 ms |

q4 sürümü q8'den bir doğru eşleşme eksik, ama beş kat hızlı ve üçte bir daha küçüktür. "Sistemde yok" diyebilmek için doğru ve ilgisiz sonucun ayrılması gerekir; e5 ve gte modellerinde ikisinin puanı iç içedir.

## Birleşik aramanın sonucu

Benzerlik eşiği 0,34 (yetenekte 0,55), sözcük payı 0,15, göreli sınır 0,65'tir.

- **Seçim kümesi:** modelin ve eşiğin seçildiği talepler. Sonuçları iyimserdir.
- **Sınama kümesi:** ilk ölçümden önce yazıldı; yetenek eşiği, bu kümenin sonuçları da görüldükten sonra eklendi.
- **Son küme:** o ayardan sonra yazıldı. Metinlerin tek tek hesaplanması ve göreli sınır daha sonra eklendi; ilk beş sonucunu değiştirmedi (7/8), ilk sıradakiler 6'dan 7'ye çıktı. En tarafsız kümedir, ama yalnızca 13 taleptir.

Örnek veri de bu projede yazıldığı için gerçek firma tanıtımlarında başarı farklı olabilir. Yayından sonra gerçek aramalarla yeniden ölçülmelidir.

### Seçim kümesi

| Ölçü | Vektör ve metin | Yalnızca metin |
|---|---|---|
| Doğru firma ilk sırada | 23/30 | 10/30 |
| Doğru firma ilk beşte | 28/30 | 11/30 |
| Karşılığı olmayan aramada firma önerilmedi | 10/12 | 10/12 |

| Talep | Vektör ve metin | Yalnızca metin | İlk önerinin dayanağı |
|---|---|---|---|
| İskelet. Malzeme: Çelik profil. Üretim yöntemi: Lazer kesim ve kaynak | 1. | 1. | Çelik profilden iskelet ve masa ayağı için lazer kesim, büküm ve kaynak yapıyoruz. |
| Tabla. Malzeme: MDF. Üretim yöntemi: CNC kesim ve kenar bantlama | 1. | 1. | MDF ve suntalam masa tablası üretiyor, CNC kesim ve kenar bantlama yapıyoruz. |
| Elektronik kontrol ve motor. Malzeme: Motor, sürücü kartı ve kumanda | 1. | 1. | Elektronik kart dizgisi, motor sürücü ve kumanda üretiyoruz. |
| Ayak pabucu. Malzeme: Plastik. Üretim yöntemi: Enjeksiyon kalıplama | 1. | 1. | Plastik enjeksiyon kalıplama ile ayak pabucu, tapa ve kapak üretiyoruz. |
| fabrika çalışanları için üzerinde logomuz olan koruyucu kıyafet | 1. | yok | İş tulumu, iş önlüğü ve reflektörlü yelek dikiyoruz. |
| halı saha takımımıza isim numara yazılı maç üniforması | 1. | yok | Süblimasyon baskılı forma, şort ve spor giyim üretiyoruz. |
| yeni doğan için hastane çıkış takımı | 3. | yok | Çift kişilik nevresim takımı |
| kafemize ahşap masa sandalye yaptırmak istiyoruz | 1. | 1. | Masif meşe ve cevizden yemek masası ve sandalye üretiyoruz. |
| dershane için öğrenci oturma düzeni | 1. | yok | Okul sırası, öğrenci sandalyesi ve yazı tahtası üretiyoruz. |
| e-ticaret siparişlerim için kargo kutusu | 1. | yok | Oluklu mukavva koli ve baskılı karton kutu üretiyoruz. |
| market poşeti yerine kumaş çanta bastıracağız | 1. | yok | Geri dönüşümlü bez torba, file ve alışveriş çantası üretiyoruz. |
| lokanta mutfağına inox tezgah | 1. | yok | Paslanmaz çelik mutfak tezgâhı, evye ve raf üretiyoruz. |
| demir parçalarımın boyanması gerekiyor | 4. | yok | İnşaat demiri 12 mm |
| site bahçesine lamba direği armatürü | 1. | yok | Sokak armatürü ve dış mekân projektörü üretiyoruz. |
| ofis tavanına ışık | 1. | 1. | LED panel ve ofis aydınlatması üretiyoruz. |
| inşaat işçisi için güvenlik botu | 2. | yok | İş tulumu, iş önlüğü ve reflektörlü yelek dikiyoruz. |
| kadınlar için el çantası koleksiyonu | 1. | 1. | Hakiki deriden kadın çantası ve cüzdan üretiyoruz. |
| butik otelimiz için banyo tekstili | 1. | yok | Banyo havlusu 70x140 |
| yatak odası için çarşaf seti | 1. | yok | Nevresim takımı, çarşaf ve yastık kılıfı dikiyoruz. |
| kendi markamızla el yıkama ürünü çıkarmak istiyoruz | 5. | yok | Çamaşır suyu, deterjan ve yüzey temizleyici üretiyoruz. |
| cilt için nemlendirici fason üretim | 1. | yok | Cilt bakım kremi, serum ve kozmetik ürün üretiyoruz. |
| ihracat yükü için tahta kasa | yok | yok | Çalışma masası 140x70 |
| banyo duvarı için karo | 3. | 2. | Banyo havlusu 70x140 |
| çerezlik kurutulmuş meyve | 1. | yok | Kuru kayısı, incir ve kuruyemiş işleyip paketliyoruz. |
| sıkma zeytin yağı şişeleme | 1. | 1. | Ayçiçek yağı ve zeytinyağı dolumu yapıyoruz. |
| kahvaltı için marmelat | 1. | 1. | Reçel, bal ve kahvaltılık sos üretiyoruz. |
| çalışma koltuğunun yüzünü yeniletmek | 1. | yok | Ofis koltuğu için sünger, kumaş ve deri döşeme yapıyoruz. |
| vidalı bağlantı için talaşlı imalat alüminyum parça | 1. | 1. | CNC torna ve freze ile alüminyum bağlantı parçası işliyoruz. |
| kışlık kaban ve rüzgarlık | 1. | yok | Polar mont, softshell ve yağmurluk üretiyoruz. |
| yağmur geçirmeyen dış cephe kaplama levhası | yok | yok | firma yok |
| uçak motoru bakımı | firma yok ✓ | 4 firma ✗ | firma yok |
| canlı büyükbaş hayvan | firma yok ✓ | firma yok ✓ | firma yok |
| cep telefonu uygulaması yazdırmak istiyorum | firma yok ✓ | firma yok ✓ | firma yok |
| düğün fotoğrafçısı | firma yok ✓ | firma yok ✓ | firma yok |
| röntgen cihazı | firma yok ✓ | firma yok ✓ | firma yok |
| elektrikli otomobil bataryası | firma yok ✓ | 5 firma ✗ | firma yok |
| akvaryum balığı | firma yok ✓ | firma yok ✓ | firma yok |
| muhasebe danışmanlığı | firma yok ✓ | firma yok ✓ | firma yok |
| ilaç hammaddesi parasetamol | firma yok ✓ | firma yok ✓ | firma yok |
| müzik aleti keman | firma yok ✓ | firma yok ✓ | firma yok |
| denizaltı kablo gemisi kiralama | 2 firma ✗ | firma yok ✓ | Kablo 3x2,5 mm NYY |
| çocuk kitabı matbaa baskısı | 4 firma ✗ | firma yok ✓ | Çalışma masası 140x70 |

### Sınama kümesi

| Ölçü | Vektör ve metin | Yalnızca metin |
|---|---|---|
| Doğru firma ilk sırada | 9/15 | 1/15 |
| Doğru firma ilk beşte | 12/15 | 1/15 |
| Karşılığı olmayan aramada firma önerilmedi | 6/8 | 6/8 |

| Talep | Vektör ve metin | Yalnızca metin | İlk önerinin dayanağı |
|---|---|---|---|
| okul için baskısız kısa kollu pamuklu üst | 1. | yok | Pamuklu iş tulumu |
| depodaki paletleri sarmak için naylon | 1. | yok | Plastik ve Ambalaj ürünlerinde depodan hızlı sevkiyat. |
| garson önlüğü ve mutfak personeli kıyafeti | 1. | yok | İş tulumu, iş önlüğü ve reflektörlü yelek dikiyoruz. |
| spor salonu için eşya dolabı | 1. | yok | Metal arşiv dolabı |
| beton dökmek için bağlayıcı torba | 1. | yok | Çimento 50 kg |
| temelde kullanılacak nervürlü demir | 1. | yok | İnşaat demiri 12 mm |
| bayram hediyesi tatlı ve şekerleme ürettirmek | 1. | yok | Fason bisküvi, çikolata ve lokum üretiyoruz. |
| salonun zeminine dokuma yer örtüsü | yok | yok | Ofis koltuğu için sünger, kumaş ve deri döşeme yapıyoruz. |
| elleri dezenfekte eden sprey | yok | yok | firma yok |
| teras için dayanıklı oturma grubu | 1. | yok | Alüminyum çerçeveli ve rattan bahçe mobilyası üretiyoruz. |
| makine içi kablolama | 2. | yok | Makine halısı, kilim ve yolluk üretiyoruz. |
| balkon kapatma doğrama | 3. | yok | Alçıpan, asma tavan ve bölme duvar üretiyoruz. |
| yazlık sandalet | yok | yok | Masif meşe ve cevizden yemek masası ve sandalye üretiyoruz. |
| meyve suyu için boş şişe | 1. | yok | PET şişe 500 ml |
| tabela için metal levha | 3. | 1. | Metal arşiv dolabı |
| drone ile çekim | firma yok ✓ | firma yok ✓ | firma yok |
| web sitesi tasarımı | firma yok ✓ | firma yok ✓ | firma yok |
| diş implantı | firma yok ✓ | firma yok ✓ | firma yok |
| kamyon lastiği | firma yok ✓ | firma yok ✓ | firma yok |
| kedi maması | 2 firma ✗ | firma yok ✓ | Makarna 500 g koli |
| cerrahi robot | firma yok ✓ | firma yok ✓ | firma yok |
| yazıcı toneri | firma yok ✓ | 1 firma ✗ | firma yok |
| bebek arabası | 4 firma ✗ | 1 firma ✗ | Organik pamuktan bebek giyimi ve zıbın dikiyoruz. |

### Son küme

| Ölçü | Vektör ve metin | Yalnızca metin |
|---|---|---|
| Doğru firma ilk sırada | 7/8 | 1/8 |
| Doğru firma ilk beşte | 7/8 | 1/8 |
| Karşılığı olmayan aramada firma önerilmedi | 5/5 | 4/5 |

| Talep | Vektör ve metin | Yalnızca metin | İlk önerinin dayanağı |
|---|---|---|---|
| öğle yemeği için kuru erişte ve pilavlık | 1. | yok | Makarna, bulgur ve bakliyat üretip paketliyoruz. |
| çocuk odası için yumuşak örtü | 1. | yok | Pike, battaniye ve yatak örtüsü üretiyoruz. |
| kasap dükkânı için çelik tezgâh ve lavabo | 1. | 1. | Paslanmaz çelik mutfak tezgâhı, evye ve raf üretiyoruz. |
| kurumsal hediye erkek cüzdanı | yok | yok | firma yok |
| elektrikli koltuk için hareket mekanizması | 1. | yok | Lineer motor ve elektrikli kaldırma kolonu montajı yapıyoruz. |
| araç yıkama köpüğü | 1. | yok | Sanayi tipi yağ çözücü ve oto bakım kimyasalı üretiyoruz. |
| paket servis için pizza kutusu | 1. | yok | Oluklu mukavva koli ve baskılı karton kutu üretiyoruz. |
| yol çalışanları için gece görünen yelek | 1. | yok | İş tulumu, iş önlüğü ve reflektörlü yelek dikiyoruz. |
| hukuki danışmanlık | firma yok ✓ | firma yok ✓ | firma yok |
| helikopter pervanesi | firma yok ✓ | firma yok ✓ | firma yok |
| ahır hayvanları için yem | firma yok ✓ | 1 firma ✗ | firma yok |
| piyano akordu | firma yok ✓ | firma yok ✓ | firma yok |
| güneş gözlüğü camı | firma yok ✓ | firma yok ✓ | firma yok |

Arama süresi (API dahil): ortanca 19 ms, en uzun 188 ms.
