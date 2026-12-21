# Faz 9 Oturum Kaydı – Puanlama ve İtiraz

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5; sonunda ayrı bir Opus oturumuyla high inceleme |
| **Dal** | `faz-9-puan-itiraz` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek; GitHub Actions sonucu oradadır |

## Yapılanlar

- Tamamlanan siparişte karşılıklı puan: alıcı kalite, zamanında teslim ve iletişim; firma ödeme ve iletişim puanı verir. Yorum isteğe bağlıdır.
- Puanlar, iki taraf da verene ya da 14 gün dolana kadar gizlidir.
- Herkese açık firma sayfası (`/firma/[id]`): ortalamalar, puan ve tamamlanan iş sayısı, sayfalı yorumlar. İlan, ürün, teklif karşılaştırma, sipariş ve profil sayfalarından açılır.
- Neden, açıklama ve ek dosyayla itiraz; karşı tarafın tek yanıtı; adım çubuğunda "İtirazda: sipariş durdu".
- Yönetici ekranı (`/yonetim/itirazlar`): itiraz, yanıt, adımlar, kapora ve dekont, yazışma ve sipariş geçmişi tek sayfada; gerekçeli karar (sürdür, iptal et, tamamlandı say).
- Yeni geçiş: `…_puan_itiraz.sql`. Yeni tablo ve yeni paket yok. Yeni özel depo `itiraz-ekleri`, yeni Postgres eklentisi `pg_cron`.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 369 test geçti (28 dosya); 14'ü bu fazda eklendi |
| `npm run test:yetki` | 238 test geçti (12 dosya); 21'i bu fazda eklendi |
| Eşzamanlı puan | İki taraf aynı anda puanladı, 5 denemenin hepsinde ikisi de açıldı |
| Sorgu süreleri (100.000 puan, 20.000 itiraz) | Firma yorumları 0,6 ms; yönetici listeleri 0,3–0,6 ms; ortalamanın yenilenmesi 3,6 ms |
| Tarayıcı, üç hesap | Alıcı 360 px, üretici 1280 px, yönetici 360 ve 1280 px: itiraz (ekli), yanıt, karar, iki tarafta sonuç, iki puan, firma sayfasına yansıma. Yatay kaydırma yok |
| Klavye | Yıldızlar boşluk ve ok tuşlarıyla verildi; hatada odak ilk boş ölçüte gitti |
| Yetkisiz erişim | Üretici yönetici ekranlarında "yalnızca yöneticiler" gördü; olmayan firma "Firma bulunamadı" verdi |

Hata ekranları (`error.tsx`) tetiklenmedi; gerçek telefonda denenmedi. `pg_cron` işinin kurulu, etkin ve çalışmış olduğu görüldü; 14 günlük açılma, işin çağırdığı işlev doğrudan çalıştırılarak denendi.

## İncelemede bulunup düzeltilenler

- Reddedilen bir puan denemesinin hata kodundan karşı tarafın puan verip vermediği anlaşılıyordu. Artık her puan kapalı eklenir, sonra açılır.
- Henüz yüklenmemiş bir dosyanın yolu itiraza ek gösterilebiliyor, dosya karardan sonra yüklenebiliyordu. Ek artık önceden yüklenmiş olmalıdır.
- Yanıt tabloya doğrudan ve boş yazılıp tek yanıt hakkı tüketilebiliyordu. Artık yalnızca işlevle yazılır.

## Kararlar ve varsayımlar

- **14 gün, siparişin tamamlanmasından başlar ve puan verme süresi de o an biter.** Yalnızca puanlar açılıp süre sürseydi, geç kalan taraf karşı puanı görüp misilleme yapabilirdi.
- **Tek kalan puanı `pg_cron` işi 10 dakikada bir açar.** Görünürlük ve ortalama aynı işlemde değişsin diye okuma sırasında hesap yapılmadı.
- **Genel puan, ölçütlerin eşit ağırlıklı ortalamasıdır.** Ölçütsüz, yalnızca `puan` ile API'ye yazılan değer her ölçüte aynı işlenir (Faz 2 testleri böyle yazıyor).
- **Firma sayfasında puanlayanın adı yazmaz,** yalnızca "Alıcı", "Üretici" ya da "Toptancı" yazar; kimin kiminle çalıştığı ticari bilgidir. Bu sütunlar API'de de kapalıdır.
- **Yorumdaki telefon ve IBAN gizlenir;** sayfa herkese açıktır.
- **Tamamlanan iş sayısı** hem alınan hem verilen işleri sayar; yönetici kararıyla tamamlanan sipariş de sayılır ve puanlanabilir. İptal edilen puanlanamaz.
- **Yanıt bir kez yazılır; yönetici yanıtı beklemeden de karar verebilir** (onay penceresi uyarır). Yönetici, tarafı olduğu siparişe karar veremez.
- **"Sürdür" kararı** itirazdan önceki adıma döner; aynı siparişte yeniden itiraz açılabilir.
- **Yöneticinin genel mesaj okuma yetkisi kaldırıldı.** Yazışmayı yalnızca itiraz varken, her açılışı kayda geçen işlevle okur.
- Puan verildiğinde bildirim gitmez; kapsamda yoktu.

## Mevcut testte değişiklik

- `src/lib/yetki/yollar.test.ts`: yönetici menüsüne "İtirazlar" eklendi.
- `src/lib/anlasma/sema.test.ts`: itirazın artık kendi şeması var; genel adım şeması onu reddediyor.
- Var olan yetki testlerine dokunulmadı.

## Kalanlar

- **Faz 7'den:** `kapora_gonder()` dekontun gerçekten yüklendiğini denetlemez; ekte kapatılan açık orada sürüyor. Etkisi, API'yi doğrudan kullanan alıcının dekontu bildirimden sonra yükleyebilmesidir.
- **Faz 10:** İşlem kaydı ekranı `yazisma_okundu` ve `itiraz_karari` satırlarını göstermeli.
- **Faz 16 (kullanıcı yapmalı):** Yeni geçiş canlı projeye uygulanmalı; `pg_cron` eklentisinin ve `suresi-dolan-puanlari-ac` işinin canlıda etkin olduğu denetlenmeli.

## Rapor

1. Tamamlanan siparişte karşılıklı puan var; puanlar iki taraf verene ya da 14 gün dolana kadar gizli.
2. Firma sayfasında ortalamalar, tamamlanan iş sayısı ve sayfalı yorumlar var; puan yoksa "Henüz puan yok" yazıyor.
3. İtiraz neden, açıklama ve ekle açılıyor, sipariş duruyor, karşı taraf yanıtlıyor, yöneticinin gerekçeli kararı iki tarafa bildiriliyor.
4. Yönetici yazışmayı yalnızca itiraz varsa okuyor; her okuma işlem kaydına yazılıyor.
5. Lint, typecheck ve build geçti; 369 birim ve 238 yetki testi geçti.
6. Tarayıcıda üç hesapla 360 ve 1280 px'te denendi; gerçek telefon ve hata ekranları denenmedi.
7. Son incelemede bulunan üç açık kapatıldı ve teste eklendi.
8. Birleştirmeden sonra ana klasörde `npm run db:sifirla` yeterli; yeni paket yok.
9. Kullanıcı yapmalı (Faz 16): canlı projede geçiş ve `pg_cron` denetimi.
10. Bilinen eksik: Faz 7'nin kapora işlevi, dekont dosyasının yüklendiğini denetlemiyor.
