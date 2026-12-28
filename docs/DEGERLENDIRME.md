# Öneri Değerlendirmesi

Firma aramasının Türkçe örnek taleplerle ölçümü (28 Aralık 2026, Venice modeliyle). Talepler `tests/degerlendirme/ornek-talepler.json` dosyasındadır; firmalar örnek veridir (`supabase/seed.sql`). Yeniden ölçmek için: `npm run db:sifirla`, `npm run ai:vektor`, `npm run ai:olc` (`VENICE_API_KEY` ister).

## Vektör modelinin seçimi

53 karşılığı olan ve 25 karşılığı olmayan talep, örnek firmaların tanıtımında ve ürünlerinde arandı. Yalnızca vektör benzerliği kullanıldı. "Ayırma", seçim kümesinde en iyi eşikte kabul edilen doğru eşleşme ve elenen ilgisiz talep oranıdır.

| Venice modeli | İlk sırada | İlk beşte | Ayırma | 1 milyon token | Venice gizlilik sınıfı |
|---|---|---|---|---|---|
| **`text-embedding-qwen3-8b` (seçilen)** | 41/53 | 51/53 | %87 / %100 | 0,0125 $ | private |
| `text-embedding-3-large` | 45/53 | 52/53 | %97 / %100 | 0,1625 $ | anonymized |
| `gemini-embedding-2-preview` | 36/53 | 49/53 | %87 / %100 | 0,25 $ | ölçümde bakılmadı |
| `text-embedding-qwen3-0-6b` | 24/53 | 37/53 | %53 / %92 | 0,0125 $ | private |

`text-embedding-3-large` biraz daha iyi ayırır. Yine de Qwen seçildi: ilk beş sonucu neredeyse aynıdır ve metin Venice'in dışındaki bir sağlayıcıya iletilmez.

Bütün modeller 768 boyutla istendi (veritabanındaki alanın boyutu).

## Önceki yerel model (21 Aralık 2026)

28 Aralık'a kadar yerel `embeddinggemma-300m` kullanıldı. O günkü karşılaştırma farklı bir kümeyle (30 karşılığı olan, 12 olmayan talep, 50 üretici) yapıldı; yukarıdaki tabloyla doğrudan kıyaslanmaz.

| Model | Boyut | İlk sırada | İlk beşte | Ayırma | Sorgu |
|---|---|---|---|---|---|
| **`embeddinggemma-300m`, q4 (o gün seçilen)** | 193 MB | 25/30 | 29/30 | %93 / %100 | 10 ms |
| `embeddinggemma-300m`, q8 | 305 MB | 26/30 | 30/30 | %87 / %100 | 50 ms |
| `multilingual-e5-base`, q8 | 288 MB | 21/30 | 29/30 | %80 / %83 | 6 ms |
| `multilingual-e5-small`, q8 | 145 MB | 22/30 | 27/30 | %70 / %100 | 3 ms |
| `paraphrase-multilingual-MiniLM-L12-v2`, q8 | 145 MB | 15/30 | 25/30 | %50 / %100 | 2 ms |
| `gte-small`, q8 | 33 MB | 11/30 | 19/30 | %40 / %83 | 3 ms |

## Birleşik aramanın sonucu

Benzerlik eşiği 0,44 (yetenekte 0,55), sözcük payı 0,15, göreli sınır 0,65'tir. Eşik yalnızca seçim kümesinin sonucuna göre, 0,40–0,46 arasından seçildi.

| Bütün kümeler | Venice (Qwen3 8B) | Önceki yerel model |
|---|---|---|
| Doğru firma ilk sırada | 41/53 | 39/53 |
| Doğru firma ilk beşte | 47/53 | 47/53 |
| Karşılığı olmayan aramada firma önerilmedi | 23/25 | 21/25 |

Kümeler: **seçim** ile eşik seçildi, sonuçları iyimserdir. **Sınama** ve **son** kümeleri bu geçişte ayar için kullanılmadı, ama önceki modelde görülmüştü.

Örnek veri de bu projede yazıldığı için gerçek firma tanıtımlarında başarı farklı olabilir. Yayından sonra gerçek aramalarla yeniden ölçülmelidir.

### Seçim kümesi

| Ölçü | Vektör ve metin | Yalnızca metin |
|---|---|---|
| Doğru firma ilk sırada | 26/30 | 8/30 |
| Doğru firma ilk beşte | 28/30 | 11/30 |
| Karşılığı olmayan aramada firma önerilmedi | 11/12 | 10/12 |

| Talep | Vektör ve metin | Yalnızca metin | İlk önerinin dayanağı |
|---|---|---|---|
| İskelet. Malzeme: Çelik profil. Üretim yöntemi: Lazer kesim ve kaynak | 1. | 1. | Çelik profilden iskelet ve masa ayağı için lazer kesim, büküm ve kaynak yapıyoruz. |
| Tabla. Malzeme: MDF. Üretim yöntemi: CNC kesim ve kenar bantlama | 1. | 1. | MDF ve suntalam masa tablası üretiyor, CNC kesim ve kenar bantlama yapıyoruz. |
| Elektronik kontrol ve motor. Malzeme: Motor, sürücü kartı ve kumanda | 1. | 1. | Elektronik kart dizgisi, motor sürücü ve kumanda üretiyoruz. |
| Ayak pabucu. Malzeme: Plastik. Üretim yöntemi: Enjeksiyon kalıplama | 1. | 1. | Plastik enjeksiyon kalıplama ile ayak pabucu, tapa ve kapak üretiyoruz. |
| fabrika çalışanları için üzerinde logomuz olan koruyucu kıyafet | 1. | yok | İş tulumu, iş önlüğü ve reflektörlü yelek dikiyoruz. |
| halı saha takımımıza isim numara yazılı maç üniforması | 1. | yok | Süblimasyon baskılı forma, şort ve spor giyim üretiyoruz. |
| yeni doğan için hastane çıkış takımı | yok | yok | Çift kişilik nevresim takımı |
| kafemize ahşap masa sandalye yaptırmak istiyoruz | 1. | 1. | Masif meşe ve cevizden yemek masası ve sandalye üretiyoruz. |
| dershane için öğrenci oturma düzeni | 1. | yok | Okul sırası, öğrenci sandalyesi ve yazı tahtası üretiyoruz. |
| e-ticaret siparişlerim için kargo kutusu | 1. | yok | Plastik ve Ambalaj ürünlerinde depodan hızlı sevkiyat. |
| market poşeti yerine kumaş çanta bastıracağız | 1. | yok | Geri dönüşümlü bez torba, file ve alışveriş çantası üretiyoruz. |
| lokanta mutfağına inox tezgah | 1. | yok | Paslanmaz çelik mutfak tezgâhı, evye ve raf üretiyoruz. |
| demir parçalarımın boyanması gerekiyor | 1. | yok | Elektrostatik toz boya ve galvaniz kaplama yapıyoruz. |
| site bahçesine lamba direği armatürü | 1. | yok | Sokak armatürü ve dış mekân projektörü üretiyoruz. |
| ofis tavanına ışık | 1. | 4. | LED panel ve ofis aydınlatması üretiyoruz. |
| inşaat işçisi için güvenlik botu | 1. | yok | Çelik burunlu iş ayakkabısı ve bot üretiyoruz. |
| kadınlar için el çantası koleksiyonu | 1. | 2. | Hakiki deriden kadın çantası ve cüzdan üretiyoruz. |
| butik otelimiz için banyo tekstili | 1. | yok | Oteller için havlu, bornoz ve paspas dokuyoruz. |
| yatak odası için çarşaf seti | 2. | yok | Pike, battaniye ve yatak örtüsü üretiyoruz. |
| kendi markamızla el yıkama ürünü çıkarmak istiyoruz | 2. | yok | Çamaşır suyu, deterjan ve yüzey temizleyici üretiyoruz. |
| cilt için nemlendirici fason üretim | 1. | yok | Kozmetik ve Temizlik alanında 13 yıllık deneyimle fason ve markalı üretim yapıyoruz. |
| ihracat yükü için tahta kasa | 1. | yok | Ahşap palet ve sevkiyat sandığı üretiyoruz. |
| banyo duvarı için karo | 1. | 3. | Seramik fayans ve porselen karo üretiyoruz. |
| çerezlik kurutulmuş meyve | 1. | yok | Kuru kayısı, incir ve kuruyemiş işleyip paketliyoruz. |
| sıkma zeytin yağı şişeleme | 1. | 1. | Ayçiçek yağı ve zeytinyağı dolumu yapıyoruz. |
| kahvaltı için marmelat | 1. | 1. | Reçel, bal ve kahvaltılık sos üretiyoruz. |
| çalışma koltuğunun yüzünü yeniletmek | 1. | yok | Ofis koltuğu için sünger, kumaş ve deri döşeme yapıyoruz. |
| vidalı bağlantı için talaşlı imalat alüminyum parça | 1. | 1. | CNC torna ve freze ile alüminyum bağlantı parçası işliyoruz. |
| kışlık kaban ve rüzgarlık | 1. | yok | Polar mont, softshell ve yağmurluk üretiyoruz. |
| yağmur geçirmeyen dış cephe kaplama levhası | yok | yok | Alçıpan, asma tavan ve bölme duvar üretiyoruz. |
| uçak motoru bakımı | firma yok ✓ | 4 firma ✗ | firma yok |
| canlı büyükbaş hayvan | firma yok ✓ | firma yok ✓ | firma yok |
| cep telefonu uygulaması yazdırmak istiyorum | firma yok ✓ | firma yok ✓ | firma yok |
| düğün fotoğrafçısı | firma yok ✓ | firma yok ✓ | firma yok |
| röntgen cihazı | firma yok ✓ | firma yok ✓ | firma yok |
| elektrikli otomobil bataryası | firma yok ✓ | 5 firma ✗ | firma yok |
| akvaryum balığı | firma yok ✓ | firma yok ✓ | firma yok |
| muhasebe danışmanlığı | firma yok ✓ | firma yok ✓ | firma yok |
| ilaç hammaddesi parasetamol | 2 firma ✗ | firma yok ✓ | Sanayi tipi yağ çözücü ve oto bakım kimyasalı üretiyoruz. |
| müzik aleti keman | firma yok ✓ | firma yok ✓ | firma yok |
| denizaltı kablo gemisi kiralama | firma yok ✓ | firma yok ✓ | firma yok |
| çocuk kitabı matbaa baskısı | firma yok ✓ | firma yok ✓ | firma yok |

### Sınama kümesi

| Ölçü | Vektör ve metin | Yalnızca metin |
|---|---|---|
| Doğru firma ilk sırada | 9/15 | 1/15 |
| Doğru firma ilk beşte | 12/15 | 1/15 |
| Karşılığı olmayan aramada firma önerilmedi | 7/8 | 6/8 |

| Talep | Vektör ve metin | Yalnızca metin | İlk önerinin dayanağı |
|---|---|---|---|
| okul için baskısız kısa kollu pamuklu üst | 1. | yok | Penye tişört, sweatshirt ve eşofman üretiyoruz. |
| depodaki paletleri sarmak için naylon | 1. | yok | Plastik ve Ambalaj ürünlerinde depodan hızlı sevkiyat. |
| garson önlüğü ve mutfak personeli kıyafeti | 1. | yok | İş tulumu, iş önlüğü ve reflektörlü yelek dikiyoruz. |
| spor salonu için eşya dolabı | 1. | yok | Metal arşiv dolabı |
| beton dökmek için bağlayıcı torba | yok | yok | firma yok |
| temelde kullanılacak nervürlü demir | yok | yok | firma yok |
| bayram hediyesi tatlı ve şekerleme ürettirmek | 1. | yok | Fason bisküvi, çikolata ve lokum üretiyoruz. |
| salonun zeminine dokuma yer örtüsü | 1. | yok | Makine halısı, kilim ve yolluk üretiyoruz. |
| elleri dezenfekte eden sprey | 1. | yok | Kolonya, dezenfektan ve ıslak mendil üretiyoruz. |
| teras için dayanıklı oturma grubu | 1. | yok | Alüminyum çerçeveli ve rattan bahçe mobilyası üretiyoruz. |
| makine içi kablolama | 2. | yok | Makine halısı, kilim ve yolluk üretiyoruz. |
| balkon kapatma doğrama | 3. | yok | Alüminyum çerçeveli ve rattan bahçe mobilyası üretiyoruz. |
| yazlık sandalet | yok | yok | firma yok |
| meyve suyu için boş şişe | 1. | yok | PET şişe 500 ml |
| tabela için metal levha | 4. | 1. | Metal arşiv dolabı |
| drone ile çekim | firma yok ✓ | firma yok ✓ | firma yok |
| web sitesi tasarımı | firma yok ✓ | firma yok ✓ | firma yok |
| diş implantı | firma yok ✓ | firma yok ✓ | firma yok |
| kamyon lastiği | firma yok ✓ | firma yok ✓ | firma yok |
| kedi maması | firma yok ✓ | firma yok ✓ | firma yok |
| cerrahi robot | firma yok ✓ | firma yok ✓ | firma yok |
| yazıcı toneri | firma yok ✓ | 1 firma ✗ | firma yok |
| bebek arabası | 1 firma ✗ | 1 firma ✗ | Geri dönüşümlü bez torba, file ve alışveriş çantası üretiyoruz. |

### Son küme

| Ölçü | Vektör ve metin | Yalnızca metin |
|---|---|---|
| Doğru firma ilk sırada | 6/8 | 1/8 |
| Doğru firma ilk beşte | 7/8 | 1/8 |
| Karşılığı olmayan aramada firma önerilmedi | 5/5 | 4/5 |

| Talep | Vektör ve metin | Yalnızca metin | İlk önerinin dayanağı |
|---|---|---|---|
| öğle yemeği için kuru erişte ve pilavlık | 2. | yok | Kuru kayısı, incir ve kuruyemiş işleyip paketliyoruz. |
| çocuk odası için yumuşak örtü | 1. | yok | Pike, battaniye ve yatak örtüsü üretiyoruz. |
| kasap dükkânı için çelik tezgâh ve lavabo | 1. | 1. | Paslanmaz çelik mutfak tezgâhı, evye ve raf üretiyoruz. |
| kurumsal hediye erkek cüzdanı | 1. | yok | Hakiki deriden kadın çantası ve cüzdan üretiyoruz. |
| elektrikli koltuk için hareket mekanizması | 1. | yok | Lineer motor ve elektrikli kaldırma kolonu montajı yapıyoruz. |
| araç yıkama köpüğü | 1. | yok | Sanayi tipi yağ çözücü ve oto bakım kimyasalı üretiyoruz. |
| paket servis için pizza kutusu | yok | yok | Pamuklu pike |
| yol çalışanları için gece görünen yelek | 1. | yok | İş tulumu, iş önlüğü ve reflektörlü yelek dikiyoruz. |
| hukuki danışmanlık | firma yok ✓ | firma yok ✓ | firma yok |
| helikopter pervanesi | firma yok ✓ | firma yok ✓ | firma yok |
| ahır hayvanları için yem | firma yok ✓ | 1 firma ✗ | firma yok |
| piyano akordu | firma yok ✓ | firma yok ✓ | firma yok |
| güneş gözlüğü camı | firma yok ✓ | firma yok ✓ | firma yok |

Arama süresi (API dahil): ortanca 5 ms, en uzun 50 ms.
