# Faz 5 Oturum Kaydı – Arama ve Toptan Stok

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5 |
| **Dal** | `faz-5-arama-stok` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek; GitHub Actions sonucu oradadır |

## Yapılanlar

- Akışta Türkçe metin araması; tür, kategori ve doğrulanmış firma filtresi. Hepsi adres çubuğunda tutulur.
- Etkin filtreler ayrı ayrı ya da tek dokunuşla temizlenir; filtreli listede sonuç sayısı görünür. Filtreler telefonda açılır paneldedir.
- Stok kataloğu: liste, "Ürünlerim", tek toptancının kataloğu, ürün ayrıntısı, ekleme, düzenleme, katalogdan kaldırma ve geri koyma.
- Kademeli fiyat: form, küçük tablo ve yazılan adede göre fiyat hesabı.
- Yeni geçiş: arama işlevleri ve metin dizini, filtre ve katalog dizinleri, fiyat kademesi kuralı, ürünü tek işlemde yazan işlev. Yeni tablo ya da sütun yok.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 118 test geçti (15 dosya) |
| `npm run test:yetki` | 163 test geçti (8 dosya); 38'i bu fazda eklendi |
| Sorgu süreleri (20.000 ilan) | Filtreli akış 1 ms altı; seyrek sözcük 2 ms; 15.000 ilana uyan sözcük 27 ms; en ağır sayım 47 ms |
| Tarayıcı, 360 px | Arama, panel, geri ve ileri tuşu, filtre temizleme, ürün ekleme, hata iletileri, ayrıntı, "Ürünlerim"; yatay kaydırma yok |
| Tarayıcı, 1280 px | Akış filtresi ve katalog |
| Yetkisiz erişim | Kısıtlı ilan aramada, sayıda ve işlev doğrudan çağrılınca çıkmadı; katalogdan kaldırılan ürünü ziyaretçi açamadı |
| Elle değiştirilen istek | Başkasının ürün kimliğiyle düzenleme reddedildi |

## Kararlar ve varsayımlar

- **Metin dizini RLS altında kendiliğinden kullanılamıyor** (PostgreSQL, güvenli sayılmayan işleci dizine indirmez). Bu yüzden kimlikleri bulan iç işlev `security definer`dır; görünürlük kuralını kendisi uygular, dönen satırlar yeniden RLS'ten geçer.
- **Arama sözcük başından eşleşir:** "tulum", "tulumu" bulur; "plik", "iplik" bulmaz. Büyük I iki anlama gelebildiği için ("IŞIK", "IP65") iki okunuşu da denenir.
- **En az sipariş adedi ilk kademenin adedidir;** ayrı sütun iki değerin çelişmesine yol açardı.
- **Çakışma:** kademe yalnızca başlangıç adedini taşır, bitiş sorulmaz; aynı adet iki kez yazılamaz. Eşit fiyat kabul edilir.
- **Ürün görseli** faz dosyasında yoktu; tabloda sütunu ve Faz 4'te bu faza bırakılan depo hazır olduğu için isteğe bağlı tek görsel eklendi.
- "Doğrulanmış firma" filtresi, ilanı açan firmanın durumuna bakar. Filtreler "İlanlarım" listesinde yoktur.
- Akışta birincil düğme "Ara" oldu; "İlan aç" ikincil düğmeye çevrildi.
- Katalogda arama ve filtre yoktur; faz dosyası bunları yalnızca ilanlar için ister.

## Mevcut testte değişiklik

`src/lib/yetki/yollar.test.ts`: menüye "Stok" eklendiği için beklentiler güncellendi. Var olan yetki testlerine dokunulmadı.

## Kalanlar

- **Sonraki fazlar:** `gonderiler` okuma kuralı değişirse `gonderi_ara_kimlikler()` da değişmeli.
- **Faz 6:** toptancının teklifinde katalog fiyatı önerilecekse `gecerliBirimFiyat()` kullanılmalı.
- **Faz 16:** yeni geçiş canlı projeye uygulanmalı (kullanıcı yapmalı).
- Tarayıcı atlanıp doğrudan sunucuya gönderilen görsel küçültülmez; tür ve boyut sınırı yine uygulanır (Faz 4'teki gibi).

## Rapor

1. Akışta Türkçe arama, üç filtre, paylaşılabilir adres ve tek dokunuşla temizleme bitti.
2. Stok kataloğu bitti: liste, ayrıntı, ekleme, düzenleme, kademeli fiyat ve adede göre hesap.
3. Kısıtlı ilan yetkisizin aramasında da sonuç sayısında da çıkmıyor.
4. Fiyat kuralı ve sahiplik hem sunucuda hem veritabanında denetleniyor.
5. Lint, typecheck ve build geçti; 118 birim ve 163 yetki testi geçti.
6. Tarayıcıda 360 px ve 1280 px'te denendi; elle değiştirilen istek reddedildi.
7. GitHub Actions sonucu birleştirme isteğinin sayfasındadır.
8. Birleştirmeden sonra ana klasörde `npm run db:sifirla` gerekir; yeni paket yok.
9. Kullanıcı yapmalı: yok (canlıya geçiş Faz 16'da).
10. Yapılamayan yok.
