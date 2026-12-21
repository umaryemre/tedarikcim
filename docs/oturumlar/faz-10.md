# Faz 10 Oturum Kaydı – Yönetici Paneli

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5; sonunda ayrı bir Opus oturumuyla yetki ve durum geçişi incelemesi |
| **Dal** | `faz-10-yonetici` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek; GitHub Actions sonucu oradadır |

## Yapılanlar

- `/yonetim`: bekleyen başvuru, itiraz ve şikâyet sayıları; yönetim sayfalarının ortak menüsü. Üst menüde tek "Yönetim" bağlantısı var.
- Bütün yönetim listeleri aynı tabloyu kullanır (dar ekranda kart); karar, satırın ayrıntı sayfasında verilir.
- İlan şikâyeti: ilan sayfasından neden ve açıklamayla. Yönetici ilanı gerekçeyle kaldırır ya da şikâyeti yersiz bulur.
- Kullanıcı arama (ad, firma), hesabı gerekçeyle askıya alma ve yeniden açma. Askıdaki kullanıcı her sayfada gerekçeyi görür.
- İşlem kaydı ekranı: yapan kişi, işlem ve tarih filtresi; gerekçe sütunu. Başvuru ve itiraz kararlarının gerekçesi de artık kayda yazılır.
- Başvuru, ilan ve hesap kararları ilgili kişiye bildirim olarak gider.
- Yeni geçiş: `…_yonetici.sql`. Yeni tablo `ilan_sikayetleri` (RLS açık). Yeni paket yok.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 393 test geçti (31 dosya); 24'ü bu fazda eklendi |
| `npm run test:yetki` | 268 test geçti (13 dosya); 30'u bu fazda eklendi |
| Yönetici olmayanın erişimi | `/yonetim` altındaki 9 sayfa ve 5 yönetici işlemi, rolsüz, oturumsuz ve askıdaki hesapla reddedildi; veritabanı işlevleri de ayrıca sınandı |
| Eşzamanlılık | Kaldırma ile şikâyet, kaldırma ile askı 8'er kez aynı anda çalıştı; asılı şikâyet ya da kilitlenme olmadı |
| Sorgu süreleri (100.000 işlem kaydı, 20.000 şikâyet) | Listeler 0,1–0,6 ms, özet 6 ms, kişi adına göre süzme 23 ms |
| Tarayıcı | 360 px: şikâyet, ilan kararı, askıdaki hesap, bütün yönetim listeleri. 1280 px: kullanıcılar, askıya alma, başvuru reddi, işlem kaydı filtresi. Yatay kaydırma ve konsol hatası yok |

Hata ekranı (`error.tsx`) tetiklenmedi; akış yalnızca klavyeyle ve gerçek telefonda denenmedi.

## İncelemede ve denemede bulunup düzeltilenler

- Örnek verideki kullanıcı kimlikleri sıkı UUID denetiminden geçmiyor, kullanıcı sayfası açılmıyordu.
- Askıya alma, aynı anda süren teklif kabulüyle ya da ilan kaldırmayla kilitlenebiliyordu.
- Kaldırma sürerken gelen şikâyet, kaldırılmış ilanda kapatılamadan kalabiliyordu.
- Yönetici, API'den başkasının rolünü gerekçesiz değiştirebiliyordu. Yetki kaldırıldı.
- Sahibi, şikâyet edilmiş ilanı silip şikâyetleri yok edebiliyor, kaldırılmış ilanın parçalarını değiştirebiliyordu.
- Siparişi durdurmayan itiraza API'den yazılan karar kayda geçmiyordu.
- Askıdaki hesap bildirimlerini açamıyordu; askıdaki alıcının ilanına eski teklif sahibi yeni teklif verebiliyordu.

## Kararlar ve varsayımlar

- **Askıdaki hesap oturum açabilir ve kayıtlarını okur, hiçbir şey yazamaz.** Oturum kapatılsaydı gerekçeyi göremezdi. Engel veritabanındadır, açık oturumun belirteci geçerli olsa da çalışır. Parola değişikliği serbesttir.
- **Askıdaki hesabın ilanları ve ürünleri gizlenir,** açılınca geri gelir. Teklifi kabul edilemez. Süren siparişi olduğu yerde kalır; karşı taraf itiraz açabilir, kararı yönetici verir.
- **Yönetici hesabı askıya alınamaz;** `yonetici` rolünü yalnızca sunucu verir ve alır.
- **İlan kaldırma geri alınamaz.** Bekleyen şikâyetler haklı sayılır, bekleyen teklifler reddedilir, yapılmış anlaşmalar sürer.
- **Onayın gerekçesi sabit bir cümledir:** yönetici onay penceresinde levhayı karşılaştırdığını onaylar, kayda bu yazılır.
- **Şikâyet yalnızca ilan içindir;** stok kataloğu ürünleri şikâyet edilemez. Faz dosyası yalnızca ilanı sayıyor.
- **Şikâyet edenin adını yalnızca yönetici görür.** Sınır saatte 10 şikâyettir.
- **Kişi filtresi işlemi yapanı arar.** Bir kullanıcı hakkındaki kararlar kendi sayfasındaki "Hesabın geçmişi" bölümündedir.
- **Kategoriler** API'den yönetici tarafından da değiştirilemez; ekranı yoktu ve kayda geçmiyordu.

## Mevcut testte değişiklik

- `src/lib/yetki/yollar.test.ts`: yönetici menüsü tek bağlantıya indi, girişten sonra `/yonetim` açılır.
- Var olan yetki testlerine dokunulmadı.

## Kalanlar

- **Faz 7'den:** `kapora_gonder()` dekontun gerçekten yüklendiğini denetlemez.
- Stok kataloğundaki ürünü yönetici tek tek kaldıramaz; hesabı askıya alınca bütün ürünleri gizlenir.
- **Sonraki fazlar:** yeni tablo açan geçiş `askida_engelle` tetikleyicisini eklemelidir; yetki testi bunu denetler.
- **Faz 16 (kullanıcı yapmalı):** yeni geçiş canlı projeye uygulanmalı, ilk yönetici rolü sunucudan verilmeli.

## Rapor

1. Yönetim paneli tamam: özet, başvurular, itirazlar, ilan şikâyetleri, kullanıcılar, işlem kaydı.
2. İlan gerekçeyle kaldırılıyor; akışta, aramada ve doğrudan bağlantıda görünmüyor, sahibi gerekçeyi okuyor.
3. Askıya alınan kullanıcı açık oturumunda bile işlem yapamıyor; engel veritabanında.
4. Her yönetici kararı kişi, zaman ve gerekçeyle işlem kaydında; kayıt değiştirilemiyor ve silinemiyor.
5. Lint, typecheck ve build geçti; 393 birim ve 268 yetki testi geçti.
6. 360 ve 1280 px'te denendi; gerçek telefon, yalnızca klavye ve hata ekranı denenmedi.
7. Ayrı inceleme kritik açık bulmadı; bulduğu dokuz sorun düzeltildi.
8. Birleştirmeden sonra ana klasörde `npm run db:sifirla` yeterli; yeni paket yok.
9. Kullanıcı yapmalı (Faz 16): geçişi canlı projeye uygulamak, ilk yöneticiyi sunucudan atamak.
10. Bilinen eksik: stok ürünü tek tek kaldırılamıyor; Faz 7'nin dekont denetimi açığı sürüyor.
