# Faz 8 Oturum Kaydı – Mesajlaşma ve Bildirim

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5 |
| **Dal** | `faz-8-mesajlasma` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek; GitHub Actions sonucu oradadır |

## Yapılanlar

- Teklif başına tek sohbet; teklif kabul edilince aynı sohbet anlaşmaya bağlanır. Karşılaştırma ekranında, "Tekliflerim"de ve sipariş sayfasında "Mesaj yaz" düğmesi.
- Canlı sohbet: gönderilen mesaj karşı tarafta yenilemeden görünür, eskiler 50'şer yüklenir, gönderilemeyen mesaj sekmede saklanır ve "Yeniden gönder" sunulur.
- Anlaşma öncesi telefon ve IBAN, kayıttan önce `[gizlendi]` olur; nedeni mesajın altında yazar.
- Bildirimler: yeni teklif, kabul, ret, sipariş adımları, yeni mesaj. Menüde canlı sayaç, bildirime basınca ilgili kayıt, tümünü okundu yapma.
- Yeni geçiş: `sohbetler` için beş sütun, dizinler, tetikleyiciler, `sohbet_ac()` ve `iletisim_maskele()`. Yeni tablo ve yeni paket yok. `supabase/config.jsonc` içinde Realtime açıldı.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 355 test geçti (26 dosya); 92'si bu fazda eklendi |
| `npm run test:yetki` | 217 test geçti (11 dosya); 15'i bu fazda eklendi |
| Gizleme | 45 numara yazımı gizlendi, 28 adet, fiyat, ölçü ve tarih örneği değişmedi; veritabanı işlevi bunlarda ve 400 rastgele metinde aynı sonucu verdi |
| Canlı kanal yetkisi | Taraf mesajı aldı; ilgisiz firma süzgeçli ve süzgeçsiz dinlemede hiçbir satır almadı; oturumsuz dinleme reddedildi |
| Sorgu süreleri (126.000 mesaj, 20.000 bildirim) | Mesaj sayfası 0,1 ms; sohbet listesi 0,6 ms; bildirim listesi 0,3 ms; sayaç 0,1 ms |
| Tarayıcı, iki hesap | Alıcı 360 px, üretici 1280 px: iki yönde canlı mesaj, gizleme, kabulden sonra açık IBAN, sayaç, bildirimden kayda geçiş. Yatay kaydırma yok |
| Tarayıcı, uç durumlar | Bağlantı kesikken gönderim, yenileme ve yeniden gönderim; eski mesaj yüklenince okunan yerin kaymaması; sayfadan çıkınca kanaldan ayrılma |
| Yetkisiz erişim | İlgisiz hesap "Sohbet bulunamadı" gördü; oturumsuz girişe yönlendi |

Klavye, tarayıcı penceresi kısaltılarak denendi; gerçek telefonda denenmedi. Hata ekranları (`error.tsx`) tetiklenmedi.

## Kararlar ve varsayımlar

- **Gizleme iki yerdedir:** sunucudaki saf işlev ve veritabanı tetikleyicisi. Faz 2 testleri tarafın `mesajlar` tablosuna doğrudan yazabildiğini doğruladığı için yetki kaldırılmadı; doğrudan yazılan mesaj da gizlenir.
- **"Anlaşma öncesi", teklife bağlı anlaşma kaydı yokken demektir.** Sonradan iptal edilen anlaşmada gizleme geri gelmez. Eski mesajdaki gizli numara anlaşmadan sonra da açılmaz; ham hali hiç saklanmaz.
- **Belirsiz yazımlar:** `540 750 1000` gibi, cep numarasıyla aynı biçimde gruplanmış sayılar gizlenir. Sıfırsız ve bitişik sabit hat (`2125551234`) barkod ya da vergi numarası olabileceği için gizlenmez. Yazıyla ("beş yüz otuz iki") ya da birkaç mesaja bölünerek verilen numara yakalanmaz.
- **Kapanmış teklifte yeni sohbet açılmaz,** açılmış olan sürer.
- **Sohbette karşı tarafın firma adı, firması yoksa ad soyadı görünür** (sipariş ekranındaki gibi).
- **Bildirimler tetikleyiciyle yazılır;** işlem geri alınırsa bildirim de yazılmaz. Mesaj metni bildirime konmaz, yalnızca gönderen yazılır. Okunmamış mesajlar için sohbet başına tek bildirim vardır.
- **Ret bildirimi** `/tekliflerim?teklif=<id>` ile tek teklifi açar. Geri çekilen ve düzenlenen teklif için bildirim yoktur.
- **Bildirim sayacı da canlıdır** (`performans.mdc` buna izin verir); sohbet kanalı ise yalnızca sohbet açıkken dinlenir.
- **Mesaj sınırı** dakikada 30'dur.

## Mevcut testte değişiklik

`src/lib/yetki/yollar.test.ts`: menüye "Mesajlar" eklendi. Var olan yetki testlerine dokunulmadı.

## Yerel ortam

Ana klasördeki Supabase, Realtime kapalıyken başlatılmıştı ve yeniden başlatılmadı. Yanına CLI'nın kullandığı sürümle `supabase_realtime_tedarikcim` konteyneri elle eklendi; açık bırakıldı. Birleştirmeden sonra ana klasörde bir kez `npm run db:durdur` ve `npm run db:baslat` çalıştırılırsa CLI Realtime'ı kendisi kurar.

## Kalanlar

- **Faz 9:** İtiraz kararı `anlasma_olaylari` satırı yazarsa iki tarafa kendiliğinden bildirilir; `yapan_id` yönetici olmalıdır. Doğrulama kararı için bildirim yoktur (faz kapsamında değildi).
- **Faz 10:** Yönetici sohbetleri veritabanında okuyabilir ama ekranı yoktur.
- Teklif notu ve ilan açıklamasındaki telefon numaraları gizlenmez; kapsam yalnızca mesajlardı.
- **Faz 16 (kullanıcı yapmalı):** yeni geçiş canlı projeye uygulanmalı ve canlı projede Realtime'ın açık olduğu denetlenmeli.

## Rapor

1. Taraflar teklif ve anlaşma üzerinden canlı yazışıyor; anlaşmadan önce telefon ve IBAN kayıttan önce gizleniyor.
2. Yeni teklif, kabul, ret, sipariş adımı ve yeni mesaj bildirimi var; menüdeki sayaç canlı.
3. Sohbetin tarafı olmayan ne okuyabiliyor ne canlı dinleyebiliyor; gerçek Realtime ile test edildi.
4. Gönderilemeyen mesaj saklanıyor; yeniden gönderilince ikinci kez yazılmıyor.
5. Lint, typecheck ve build geçti; 355 birim ve 217 yetki testi geçti.
6. Tarayıcıda iki hesapla 360 ve 1280 px'te denendi; gerçek telefon klavyesi ve hata ekranları denenmedi.
7. GitHub Actions sonucu birleştirme isteğinin sayfasındadır.
8. Birleştirmeden sonra ana klasörde `npm run db:durdur`, `npm run db:baslat`, `npm run db:sifirla` gerekir (Realtime açıldı); yeni paket yok.
9. Kullanıcı yapmalı: Faz 16'da canlı projede geçiş ve Realtime ayarı.
10. Bilinen eksik: yazıyla ya da mesajlara bölünerek verilen numara yakalanmaz.
