# Faz 11 Oturum Kaydı – AI: Talep Düzenleme ve Parça Ayırma

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5 |
| **Dal** | `faz-11-ai-talep` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek; GitHub Actions sonucu oradadır |

## Yapılanlar

- İlan formunda açıklamanın altında "Öneri al": serbest metinden ürün, ölçü, malzeme, adet ve teslim tarihi çıkarır, eksikleri en fazla beş soruyla ister. "Forma aktar" ilgili alanları doldurur.
- Üretim talebinde "Parçalara ayır": ad, malzeme, üretim yöntemi ve adet önerir. Onaylanan parçalar "Öneri" etiketiyle listeye eklenir, düzenlenir ve ilanla birlikte kaydedilir.
- Yanıt tamamlanan satırlar halinde akar; beklerken "İptal" vardır, yazılan metin yerinde kalır.
- Ortak altyapı: sağlayıcı arayüzü (Claude ve sahte), şema denetimi ve bir kez yeniden isteme, 45 saniye sınırı, hız sınırı, günlük kota, kullanım kaydı.
- Yeni geçiş: `…_ai_kullanimi.sql` (RLS açık). Yeni paket: `@anthropic-ai/sdk` 1.23.0.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 460 test geçti (38 dosya); 67'si bu fazda eklendi |
| `npm run test:yetki` | 273 test geçti (14 dosya); 5'i bu fazda eklendi |
| Komut enjeksiyonu | 4 saldırı metni veri alanından çıkamadı; kandırılmış model yanıtının uydurma değeri, fazla alanı ve düz metni kullanıcıya ulaşmadı |
| Kota | 10 eşzamanlı istek 3'lük kotayı aşamadı |
| Tarayıcı, 360 px | Boş metin hatası, akış, iptal, soru yanıtlama, forma aktarma, parça ekleme; özellik kapalıyken elle ilan açma |
| Tarayıcı, 1280 px | Öneriden yayınlanan ilana kadar bütün akış, dolu kota, erişilemeyen servis |

Yatay kaydırma ve beklenmeyen konsol hatası yok. **Gerçek Claude API hiç çağrılmadı:** tarayıcı denemeleri kural tabanlı sahte sağlayıcıyla, SDK testleri taklit ağ yanıtıyla yapıldı. Türkçe talimatların gerçek modeldeki kalitesi, yanıt süresi ve sistem metninin önbelleğe girip girmediği bilinmiyor. Ekran okuyucuyla ve gerçek telefonda denenmedi.

## Kararlar ve varsayımlar

- **Malzeme ve üretim yöntemi parçanın açıklamasına yazılır;** yeni sütun açılmadı. Teklif, sipariş ve düzenleme ekranları olduğu gibi çalışır.
- **Öneri ilan formunun içindedir** ve var olan açıklama alanını okur; ayrı metin kutusu ya da sohbet yoktur.
- **Metne dayanmayan değer sunucuda silinir.** Modelin beyanına güvenilmez. Kural katıdır: model metinde geçmeyen tek sözcük eklerse alan boş kalır.
- **Parça önerisinde** malzeme ve yöntem metinde yazmasa da önerilebilir; fazın istediği budur. Parça adedi, ürün başına sayı ile ilandaki adedin çarpımıdır.
- **Yalnızca alıcıya ve yeni ilanda** açıktır. İlan düzenlemede yoktur; parçaları teklife bağlanmış ilanı karıştırmasın.
- **Günlük hak 20'dir,** iki iş ortak kullanır, `AI_GUNLUK_KOTA` ile değişir. İptal ve token harcayan hata sayılır, servise ulaşamayan istek sayılmaz.
- **E-posta da gizlenir;** faz dosyası yalnızca vergi numarası, telefon ve IBAN'ı sayıyordu. Açıklamaya yazılmış kişi ve firma adları gizlenmez; form bunların gönderildiğini söyler.
- **Efor iki işte de `low`:** kısa ve hızlı yanıt için. Gerçek modelle denenince yeniden değerlendirilmeli.
- **Modelin reddi** hata sayılır, başka modele geçilmez; form elle doldurulur.
- **Kullanım kaydında metin yoktur;** yalnızca işlem, model, durum ve token sayısı tutulur.

## Kalanlar

- **Kullanıcı yapmalı:** Claude API anahtarını `.env.local` dosyasına (Faz 16'da barındırma ayarlarına) yazmak, Console'da harcama sınırı koymak ve gerçek modelle "Elektrikli yükselen masa" talebini denemek. Faz dosyasındaki bu kabul ölçütü o yüzden işaretsizdir.
- İptalden sonra ekrandaki kalan hak bir fazla görünebilir; sonraki öneride ya da yenilemede düzelir.
- **Faz 12:** yeni yapay zekâ ucu `oneriYaniti()` ile yazılmalı; `ai_kullanimi.islem` kısıtına yeni işlem adı eklenmelidir.
- **Faz 7'den:** `kapora_gonder()` dekontun gerçekten yüklendiğini denetlemez.

## Rapor

1. Talep düzenleyici ve parça ayırıcı ilan formunda çalışıyor; öneri, kullanıcı onaylamadan kaydedilmiyor.
2. Anahtar yokken, servis hata verince ve kota dolunca form elle doldurulup ilan açılabiliyor.
3. Metinde olmayan değer sunucuda siliniyor; telefon, IBAN, vergi numarası ve e-posta modele gitmeden gizleniyor.
4. Kota veritabanında, eşzamanlı isteklerle aşılamıyor; `ai_kullanimi` tablosunda RLS açık.
5. Lint, typecheck ve build geçti; 460 birim ve 273 yetki testi geçti.
6. 360 ve 1280 px'te denendi; ekran okuyucu ve gerçek telefon denenmedi.
7. Yapılamayan: gerçek Claude API denemesi. Masa örneği yalnızca sahte sağlayıcıyla doğrulandı, kabul ölçütü işaretsiz.
8. Birleştirmeden sonra ana klasörde `npm install` ve `npm run db:sifirla` gerekir.
9. Kullanıcı yapmalı: API anahtarı, harcama sınırı, gerçek modelle deneme; Faz 16'da geçişi canlı projeye uygulamak.
