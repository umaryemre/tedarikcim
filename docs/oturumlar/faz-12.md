# Faz 12 Oturum Kaydı – AI: Arama ve Eşleştirme

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5 |
| **Dal** | `faz-12-ai-eslestirme` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek; GitHub Actions sonucu oradadır |

## Yapılanlar

- **Üretici bul** (`/uretici-bul`): ürün serbest cümleyle anlatılır; onu üreten ya da benzerini satan en çok 10 firma çıkar.
- **Parça başına öneri:** ilan sahibi, ilan sayfasında her parça için en çok 5 üretici görür; bölümler açılır kapanır. Toptan alımda toptancılar önerilir.
- **Size uygun** (`/akis?liste=uygun`): üretici ve toptancı, kendi tanıtımına ve kataloğuna uyan açık talepleri görür.
- Her kart "Öneri" etiketi ve tek cümlelik neden taşır; neden, eşleşen metnin kendisidir.
- Yeni geçiş: `…_eslestirme.sql` (pgvector, `arama_kayitlari`, RLS açık). Yeni paket: `@huggingface/transformers` 4.3.2.
- Örnek veri: üreticilere ne ürettiklerini anlatan cümle ve dört parçalı "Elektrikli yükselen masa" talebi eklendi.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 477 test geçti (43 dosya); 17'si bu fazda eklendi |
| `npm run test:yetki` | 289 test geçti (15 dosya); 16'sı bu fazda eklendi |
| Masa talebi | Dört parçanın dördünde de ilk sırada doğru işi yapan üretici var |
| Doğru firma ilk beşte | 53 aramanın 47'si; yalnızca metinle 13'ü |
| Karşılığı olmayan arama | 25 aramanın 21'inde "firma bulunamadı" dendi; 4'ünde ilgisiz firma çıktı |
| Arama süresi | Yerelde API dahil ortanca 19 ms, en uzun 188 ms; arama metninin vektörü ayrıca yaklaşık 10 ms |
| 4.500 kayıtta | HNSW dizini kullanıldı: dizin sorgusu 4 ms, bütün arama 48 ms |
| Tarayıcı, 360 px | Arama, boş sonuç, alan hataları, parça önerileri, "Size uygun"; yatay kaydırma yok |
| Tarayıcı, 1280 px | "Size uygun"; üretim derlemesinde arama ve servis kapalıyken sözcük araması |

Ekran okuyucuyla ve gerçek telefonda denenmedi. Ayrıntılı tablo: `docs/DEGERLENDIRME.md`.

## Kararlar ve varsayımlar

- **Vektör modeli yereldir.** Claude API vektör üretmez; başka bir servis yeni hesap ve anahtar isterdi. `embeddinggemma-300m` altı seçenek içinde Türkçede en iyi ayırandı.
- **Öneri nedenini dil modeli yazmaz.** Eşleşen cümle aynen aktarılır; uydurma olamaz ve anahtar gerekmez. Bu yüzden yeni Claude ucu ve `ai_kullanimi` işlemi eklenmedi.
- **Vektörler ayrı tablodadır,** ilan ve firma tablolarına sütun eklenmedi: vektör yazmak `guncellenme` değerini değiştirip teklif ve sipariş sürüm denetimini bozardı.
- **Tanıtım cümlelere bölünür.** Yetenek listesi geneldir ("Seri üretim"); ne üretildiği tanıtımda yazar. Profil formundaki yardım metni bunu söyler.
- **Genel yetenekler tek başına öneri doğurmaz** (eşik 0,55); yoksa "web sitesi tasarımı" aramasına "Özel tasarım" yazan firmalar çıkıyordu.
- **Arama oturum ister:** her arama sunucuda model çalıştırır. Hız sınırı aşılınca arama durmaz, sözcüklerle sürer.
- **Stok ilanı aranmaz;** toptancının ürünü katalogdan bulunur. Firma adı da aranmaz.
- **Üretici, teklif verdiği talebi "Size uygun" listesinde görmez.** Liste en çok 20 taleptir, sayfalanmaz.

## Kalanlar

- 53 aramanın 6'sında doğru firma ilk beşe girmiyor (ör. "ihracat yükü için tahta kasa", "yazlık sandalet"). Faz dosyasındaki kabul ölçütü o yüzden işaretsizdir.
- **Faz 16:** barındırmada model ilk kullanımda indirilir (yaklaşık 215 MB) ve `AI_MODEL_KLASORU` yazılabilir bir klasör, Vercel'de `/tmp` olmalıdır. İşlev boyutu ve belleği orada denenmedi. Sığmazsa `AI_VEKTOR=kapali` ile arama sözcüklerle çalışır; kayıtlı metinlerin vektörleri `npm run ai:vektor` ile dışarıdan hesaplanabilir, parça ve talep önerileri böylece sürer.
- **Faz 7'den:** `kapora_gonder()` dekontun gerçekten yüklendiğini denetlemez.

## Rapor

1. Üretici bul, parça başına üretici önerisi ve "Size uygun" talepler çalışıyor; her öneride tek cümlelik neden var.
2. Masa talebinin dört parçasına da doğru üretici öneriliyor; uygun firma yoksa ekranda açıkça yazıyor.
3. Vektör modeli yerelde çalışıyor (anahtarsız); kapalıysa arama sözcüklerle sürüyor.
4. Gizli ilan öneride görünmüyor; `arama_kayitlari` tablosunda RLS açık ve tablo istemciye kapalı.
5. Lint, typecheck ve build geçti; 477 birim ve 289 yetki testi geçti. 360 ve 1280 px'te denendi.
6. Tam karşılanmayan ölçüt: doğru firma 53 aramanın 47'sinde ilk beşte. 25 ilgisiz aramanın 4'ünde yine de firma çıktı.
7. Denenmeyen: Vercel'de model boyutu ve belleği, ekran okuyucu, gerçek telefon.
8. Birleştirmeden sonra ana klasörde sırayla `npm install`, `npm run db:sifirla`, `npm run ai:vektor`.
9. Kullanıcı yapmalı: Faz 16'da geçişi canlı projeye uygulamak, barındırmada modeli denemek; Gemma kullanım koşullarını okumak.
