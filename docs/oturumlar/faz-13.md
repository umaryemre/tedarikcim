# Faz 13 Oturum Kaydı – Güvenlik ve Performans Denetimi

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5; iki inceleme alt ajanı (veritabanı, uygulama) yine Opus 5.5 |
| **Dal** | `faz-13-denetim` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek; GitHub Actions sonucu oradadır |

## Yapılanlar

- 23 bulgu çıktı: 1 yüksek, 10 orta, 12 düşük. 22'si kapatıldı; biri canlı ayar ister. Tablo: `docs/TEST_RAPORU.md`.
- Yeni geçiş `…_denetim.sql`; yeni tablo yok. Yeni sütunlar: `teklifler.kapora_orani`, `stok_urunleri.kaldirilma` ve `kaldirma_gerekcesi`, `arama_kayitlari.sozcukler`.
- Hız sınırına takılan kullanıcı ne kadar bekleyeceğini görür ("15 dakika sonra yeniden deneyin").
- Güvenlik başlıkları (CSP, HSTS ve diğerleri) eklendi.
- Üst menü iki sabit satır oldu; düzen kayması dört ekranda sıfırlandı.
- "Size uygun" listesi 10.000 ilanda 5,5 sn yerine 0,12 sn sürer.
- Önceki fazlardan kalanlar: dekont denetimi, iptal sonrası adet, yöneticinin tek ürünü kaldırması, kararsız test.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 496 test geçti (48 dosya); 19'u bu fazda eklendi |
| `npm run test:yetki` | 327 test geçti (17 dosya); 38'i bu fazda eklendi |
| Lighthouse, telefon | Performans 91–100, erişilebilirlik 100, CLS 0 |
| Tarayıcı, 360 ve 1280 px | 14 ekran; yatay kaydırma, konsol hatası ve CSP ihlali yok |
| Akışlar | Hız sınırı, ürün kaldırma, teklif kabulü, sahte ve gerçek dekont, betikli ilan, canlı bildirim ve mesaj |
| Arama doğruluğu | Değişmedi: 53 aramanın 47'si |

Ekran okuyucuyla ve gerçek telefonda denenmedi.

## Kararlar ve varsayımlar

- **"Stok ürünü tek tek kaldırılamıyor" notu**, Faz 10 kaydındaki yönetici eksiği olarak yorumlandı. Toptancı kendi ürününü zaten kaldırabiliyordu. Karar ürün sayfasında verilir, ayrı liste açılmadı.
- **Teklif varken açıklama kilitlenir, başlık kilitlenmez.** Faz 6'nın testi başlığın değişebildiğini denetliyor; bozulmadı. Alıcı açıklamayı düzeltmek isterse teklifleri sonuçlandırır ya da mesaj yazar.
- **Kapora oranı teklifle sabitlenir.** Firma oranını değiştirirse eski teklifleri etkilenmez; teklifi düzenlerse yeni oran yazılır.
- **IP sınırı yalnızca Vercel'de çalışır.** Uygulama doğrudan açılınca adres başlığı istemciden gelir, güvenilmez. Yerelde yalnızca hesap başına sınır vardır.
- **CSP'de `unsafe-inline` kaldı;** sayfa kabuğu derlemede üretildiği için `nonce` kullanılamıyor.
- **Menü telefonda yana kaydırılır.** Alt satıra kırılsa yükseklik role göre değişir ve sayfa kayardı.
- **Lighthouse projeye bağımlılık olarak eklenmedi.** İki kod küçültme denemesi ölçülebilir kazanç vermediği için geri alındı.

## Kalanlar

- **Faz 14:** menüde etkin sayfa sağda kalınca kendiliğinden görünür alana gelmez (ör. telefonda "Profil").
- **Faz 16, kullanıcı yapmalı:** canlı Supabase'de istemci adresini iletme ayarı ya da Auth sınırı; `require_current_password`; geçişin uygulanması; başlıkların ve LCP'nin canlı adreste yeniden ölçülmesi.
- Lighthouse'un varsayılan (hesaplamalı) kipinde LCP üç ekranda 3,1–3,3 sn'dir; gerçek yavaşlatmada 1,6 sn. Ayrıntı raporda.
- Kararsız testin nedeni saat farkıdır; durum yapay olarak üretildi, asıl hata anı yakalanmadı.

## Rapor

1. Denetimde 23 bulgu çıktı: kritik yok, 1 yüksek (uzun mesajla işlemci tüketme), 10 orta, 12 düşük. Yüksek kapatıldı, toplam 22'si kapalı.
2. Bütün tablolar dört rol ve ziyaretçiyle denendi; başkasının kaydına erişim yolu bulunmadı. `npm audit` ve depo geçmişi temiz.
3. Önceki fazların dört açığı kapandı: dekont denetimi, iptal sonrası adet, yöneticinin tek ürünü kaldırması, kararsız test.
4. Hız sınırına takılan kullanıcı bekleme süresini görüyor; CSP ve HSTS dahil güvenlik başlıkları eklendi.
5. Lighthouse telefon: performans 91–100, erişilebilirlik 100; düzen kayması en kötü ekranda 0,93'ten 0'a indi.
6. 10.000 ilanda en yavaş sorgu ("Size uygun") toptancıda 5.510 ms'den 121 ms'ye, üreticide 2.090 ms'den 62 ms'ye indi; ölçülen diğer 19 sorgu 40 ms'nin altında.
7. Lint, typecheck, build geçti; 496 birim ve 327 yetki testi geçti. 360 ve 1280 px'te denendi.
8. Tam karşılanmayan: LCP gerçek yavaşlatmada 1,6 sn, ama Lighthouse'un varsayılan kipinde üç ekranda 3,1–3,3 sn (hedef 2,5).
9. Birleştirmeden sonra ana klasörde `npm run db:sifirla`, `npm run ai:vektor`.
10. Kullanıcı yapmalı (Faz 16): canlı Supabase'de istemci adresini iletme ve `require_current_password` ayarı, canlı adreste yeniden ölçüm.
