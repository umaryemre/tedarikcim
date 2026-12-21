# Faz 7 Oturum Kaydı – Anlaşma ve Sipariş

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5 |
| **Dal** | `faz-7-siparis` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek; GitHub Actions sonucu oradadır |

## Yapılanlar

- Durum makinesi: 26 izinli geçiş tek tabloda; anlaşma kilitlenerek uygulanır ve her geçiş `anlasma_olaylari` tablosuna yazılır.
- Kapora: sabit tutar, "gönderdim" kaydı, isteğe bağlı dekont, "aldım" ya da "ulaşmadı".
- Numune: gönderildi, onaylandı, düzeltme istendi. Numunesiz anlaşmada adımlar atlanır.
- Sipariş ekranı: tek cümlelik durum, yalnızca sırası gelene eylem, adım çubuğu, koşullar, zaman çizelgesi, iptal ve itiraz.
- "Anlaşmalarım" listesi; tekliflerden ve kabulden sonra siparişe geçiş.
- Yeni geçiş: `anlasmalar` için dokuz, `kapora_kayitlari` için iki, `itirazlar` için bir sütun. Yeni tablo yok.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 263 test geçti (22 dosya); 108'i bu fazda eklendi |
| `npm run test:yetki` | 202 test geçti (10 dosya); 21'i bu fazda eklendi |
| Geçiş kuralı | Bütün durum × hedef × taraf birleşimleri gerçek işlevle, numuneli ve numunesiz, kaporalı ve kaporasız denendi |
| Yineleme | Aynı anda gelen dört istekten hep biri olay yazdı; eski sürümlü istek reddedildi |
| Sorgu süreleri (yaklaşık 20.000 anlaşma) | Bekleyenler 0,05 ms; diğerleri 0,6 ms |
| Tarayıcı, iki hesap | Alıcı 360 px, üretici 1280 px: kabulden tamamlanmaya; ulaşmayan kapora ve numune düzeltmesiyle. Yatay kaydırma yok |
| Tarayıcı, yan dallar | İptal, toptan alımda itiraz, kapora formunun hata iletileri, eski sayfadan gönderim, elle değiştirilen eylem |
| Yetkisiz erişim | İlgisiz firma siparişi ve dekontu açamadı; yönetici dekontu itirazdan önce açamadı, sonra açtı |

Hata ekranı (`error.tsx`) tarayıcıda tetiklenmedi; diğer listelerle aynı bileşeni kullanır.

## Kararlar ve varsayımlar

- **İptal yalnızca para gönderilmeden yapılır.** Alıcı kapora bildirdiyse firma tek başına iptal edemez. Para hareketi başladıktan sonra yol itirazdır; karşılıklı iptal yoktur.
- **"Ulaşmadı" `anlasildi` durumuna, "düzeltme" `kapora_onaylandi` durumuna döner.** Yeni durum açılmadı; zaman çizelgesinde kendi adlarıyla görünürler.
- **Geçişler ekrandaki sürümle gönderilir.** Durum başa dönebildiği için yalnızca duruma bakmak eski isteği durdurmazdı.
- **Kapora, toplam üzerinden hesaplanır** (fiyat × adet + kalıp + numune ücreti), kuruşa yuvarlanır.
- **Dekont isteğe bağlıdır,** eklenmesi önerilir. Gönderim tarihi anlaşma günü ile bugün arasındadır.
- **Talep metni ve taraf adları anlaşmaya kopyalanır** (Faz 6'dan kalan iş). Firma adı, yoksa ad soyad gösterilir.
- **Doğrudan eklenen kapora ve itiraz satırı yok sayılır.** Faz 2 testleri istemcinin bu tablolara yazabildiğini doğruladığı için yetki kaldırılmadı; olaya bağlı olmayan satır siparişi etkilemez.
- **Yönetici, hiçbir kapora kaydına bağlı olmayan dekont dosyasını itiraz olmadan da okuyabilir.** Var olan depo testi yöneticinin böyle bir dosyayı okumasını bekliyor. Bir kayda bağlı dekontta kural faz dosyasındaki gibidir.
- Teslim onayından sonra itiraz açılamaz; onay penceresinde yazılıdır.
- Yönetici sipariş sayfasını açamaz; itiraz ekranı Faz 9'dadır.

## Mevcut testte değişiklik

`src/lib/yetki/yollar.test.ts`: menüye "Anlaşmalarım" eklendi. Var olan yetki testlerine dokunulmadı.

## Kalanlar

- **Faz 8:** Taraflar uygulama içinde yazışamadığı için kapora hesabı bilgisi platform dışından alınır; sohbet anlaşma sayfasına bağlanmalı. Bildirimler `anlasma_gecir()` içine eklenebilir.
- **Faz 9:** İtiraz kararı siparişi ilerletmeli; önceki durum son olayın `onceki_durum` alanındadır. İtiraz listesi `olay_id` dolu satırları göstermeli.
- İptal edilen anlaşmanın teklifi "Kabul edildi" görünmeye ve ilanın adedini kilitlemeye devam eder; ilan yeniden yayınlanabilir ama adedi değişmez.
- **Faz 16:** yeni geçiş canlı projeye uygulanmalı (kullanıcı yapmalı).

## Rapor

1. Sipariş, tekliften tamamlanmaya kadar kapora, numune, üretim ve teslim adımlarıyla yürüyor.
2. Her adımı yalnızca sırası gelen taraf yapabiliyor; kural veritabanında kilit altında denetleniyor.
3. Aynı adıma iki kez basmak ikinci olay yazmıyor; iptal ve itiraz gerekçeyle çalışıyor.
4. Dekont özel depoda; taraflar açar, yönetici yalnızca itiraz varsa.
5. Lint, typecheck ve build geçti; 263 birim ve 202 yetki testi geçti.
6. Tarayıcıda iki hesapla 360 ve 1280 px'te baştan sona denendi; hata ekranı tarayıcıda tetiklenmedi.
7. GitHub Actions sonucu birleştirme isteğinin sayfasındadır.
8. Birleştirmeden sonra ana klasörde `npm run db:sifirla` gerekir; yeni paket yok.
9. Kullanıcı yapmalı: yok (canlıya geçiş Faz 16'da).
10. Yapılamayan yok; bilinen eksik: iptal sonrası ilanın adedi değiştirilemiyor.
