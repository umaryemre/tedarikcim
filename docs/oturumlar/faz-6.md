# Faz 6 Oturum Kaydı – Teklif

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5 |
| **Dal** | `faz-6-teklif` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek; GitHub Actions sonucu oradadır |

## Yapılanlar

- Teklif formu: talebin tamamı ya da tek parça; fiyat, en az adet, kalıp, numune, süre, geçerlilik, not. Toplam yazarken hesaplanır.
- "Verdiğim teklifler": durumlar, ret nedeni, düzenleme, onaylı geri çekme.
- Karşılaştırma: kapsama göre gruplar, üç sıralama, en az adet uyarısı; geniş ekranda tablo, telefonda aynı sırayla kartlar.
- Özetli onay penceresiyle kabul, isteğe bağlı nedenle ret.
- Yeni geçiş: `teklifler` için dört, `anlasmalar` için bir sütun; teklif verme kuralı, kilitli kabul ve ret işlevleri. Yeni tablo yok.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 155 test geçti (18 dosya) |
| `npm run test:yetki` | 181 test geçti (9 dosya); 18'i bu fazda eklendi |
| Eşzamanlılık | Aynı anda dört kabul isteğinden (5 tur) hep biri başarılı; kabul sürerken gelen teklif bekleyen kalmadı |
| Sorgu süreleri (20.000 ilan, 18.000 teklif) | Akış 0,3 ms; karşılaştırma 0,2 ms; "Verdiğim teklifler" 29 ms; arama 19 ms |
| Tarayıcı, 360 px | Form ve hataları, teklif listesi, düzenleme, geri çekme, karşılaştırma kartları, ret, kabul; yatay kaydırma yok |
| Tarayıcı, 1024 ve 1280 px | Karşılaştırma tablosu, parça teklifinin kabulü |
| Yetkisiz erişim | Firma karşılaştırma sayfasını açamadı; elle değiştirilen teklif kimliği reddedildi |

## Kararlar ve varsayımlar

- **Kabul ve ret kullanıcının oturumuyla çağrılır.** Sözleşme `service_role` diyordu; işlev yetkiyi `auth.uid()` ile kendi içinde denetlediği için bu daha dar bir yetkidir. Sözleşme güncellendi.
- **Alıcı ekrandayken teklif değişirse kabul olmaz.** Onayla birlikte görülen sürüm gönderilir.
- **Parça anlaşması varken tamamı için teklif kabul edilemez,** ama faz dosyası gereği kendiliğinden reddedilmez. Bütün parçalar anlaşılınca ilan kapanır.
- **Teklif varken o kapsamın adedi değişmez, teklifli parça silinmez.** Yoksa firma vermediği koşulla bağlanırdı.
- **Teklif veren, kapanan ilanı okumaya devam eder;** kazanan firmaya ilan gerekir. Arama işlevi aynı kuralla güncellendi.
- En az adedi yüksek teklif kabul edilebilir; anlaşma talep adedi üzerinden yapılır. Firma formda, alıcı onayda uyarılır.
- Varsayılan geçerlilik 14 gün, en fazla 180 gün. Süre geçince durum tarihten okunur, zamanlanmış iş yoktur.
- Firma bilgisi olmayan hesap teklif verebilir, uyarılır; kapora oranı %30 alınır.
- Alıcı kapattığı ilanın bekleyen teklifini kabul edebilir. Geri çekilen teklif karşılaştırmada görünmez.
- Karşılaştırmaya en fazla 100 teklif gelir; karar bekleyenler önceliklidir.

## Mevcut testte değişiklik

`src/lib/yetki/yollar.test.ts`: menüye "Tekliflerim" eklendi. Var olan yetki testlerine dokunulmadı; `yardimci.ts` temizliği kabulle açılan anlaşmaları da siler.

## Kalanlar

- **Faz 7:** `iptal` kapsamı kendiliğinden açar; ilanı alıcı yeniden yayınlar. Anlaşma sonrası ilan metninin değişmesi engellenmiyor, gerekirse anlaşmaya kopyalanmalı.
- **Faz 8:** teklif, kabul ve ret bildirimleri bu işlevlere eklenmeli.
- **Faz 16:** yeni geçiş canlı projeye uygulanmalı (kullanıcı yapmalı).
- Katalog fiyatından teklif önerisi yapılmadı; faz dosyası istemiyor.

## Rapor

1. Teklif verme (tamamı ya da parça), düzenleme, geri çekme ve "Verdiğim teklifler" bitti.
2. Karşılaştırma, üç sıralama, uyarılar, onaylı kabul ve nedenli ret bitti.
3. Kabul tek işlemde ve kilitli: eşzamanlı isteklerden yalnızca biri anlaşma açıyor.
4. Rakip teklifi hiçbir yoldan görünmüyor; kabul ve ret işlem kaydına yazılıyor.
5. Lint, typecheck ve build geçti; 155 birim ve 181 yetki testi geçti.
6. Tarayıcıda 360, 1024 ve 1280 px'te denendi.
7. GitHub Actions sonucu birleştirme isteğinin sayfasındadır.
8. Birleştirmeden sonra ana klasörde `npm run db:sifirla` gerekir; yeni paket yok.
9. Kullanıcı yapmalı: yok (canlıya geçiş Faz 16'da).
10. Yapılamayan yok.
