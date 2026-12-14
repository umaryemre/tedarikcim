# Ortak Sözleşme

Bütün geliştirme oturumlarının paylaştığı kısa bağlam. Kod tabanını taramak yerine bu dosya okunur. En fazla ~200 satır tutulur.

**Durum:** Bu dosya hedef yapıyı tarif eder. Bugün depoda olanlar [KOD_HARITASI.md](KOD_HARITASI.md) dosyasındadır. Tablo ve sayfalar ilgili fazda oluşturulur; sapma olursa önce bu dosya güncellenir.

## Klasör düzeni

```
src/
├── app/
│   ├── (kimlik)/         giriş, kayıt, parola sıfırlama
│   ├── (uygulama)/       oturum açmış kullanıcının sayfaları
│   ├── yonetim/          yönetici paneli
│   └── api/              yalnızca akışlı yanıt gereken uçlar (AI)
├── components/
│   ├── ui/               shadcn bileşenleri
│   └── <modul>/          modüle özgü bileşenler (gonderi, teklif, anlasma…)
└── lib/
    ├── supabase/         sunucu ve tarayıcı istemcileri, üretilen türler
    ├── yetki/            oturum ve rol kontrolü
    └── <modul>/          sema.ts, sorgular.ts, islemler.ts, kurallar.ts
supabase/
├── migrations/           sıralı geçişler
└── seed.sql              örnek veri
```

Modül klasöründeki dosyalar:

| Dosya | İçerik |
|---|---|
| `sema.ts` | Zod şemaları ve türleri |
| `sorgular.ts` | Okuma işlevleri (yalnızca sunucu) |
| `islemler.ts` | Yazma işlevleri (`"use server"`) |
| `kurallar.ts` | Saf iş kuralları; veritabanına erişmez, birim testi yazılır |

## Adlandırma

- Alan adları (tablo, sütun, modül, adres) Türkçedir ve Türkçe karakter içermez: `gonderiler`, `en_az_adet`, `/anlasmalar`.
- Tablolar çoğul ve `snake_case`; sütunlar `snake_case`; yabancı anahtar `<tekil>_id`.
- Dosya ve klasörler `kebab-case`; React bileşenleri `PascalCase`; işlev ve değişkenler `camelCase`.
- Her tabloda `id uuid`, `olusturulma timestamptz`; değişebilen tablolarda `guncellenme timestamptz`.
- Para kuruş cinsinden tam sayı tutulur (`_kurus` soneki) ve para birimi TL'dir.
- Tarihler veritabanında UTC, ekranda `Europe/Istanbul`.

## Roller

| Rol | Kod | Yapabildikleri |
|---|---|---|
| Alıcı | `alici` | Talep açar, teklifleri karşılaştırır, kabul eder, kapora kaydı girer |
| Üretici | `uretici` | Üretim taleplerine teklif verir, siparişi yürütür |
| Toptancı | `toptanci` | Stok kataloğu tutar, toptan alım taleplerine teklif verir |
| Yönetici | `yonetici` | Başvuruları, ilanları, kullanıcıları ve itirazları yönetir |

Bir hesap birden fazla rol taşıyabilir. `yonetici` rolü arayüzden alınamaz. "Doğrulanmış" bir rol değil, firmanın durumudur.

## Tablolar

| Tablo | İçerik | Faz |
|---|---|---|
| `profiller` | Kullanıcı adı ve iletişim bilgisi (`auth.users` ile bire bir) | 1 |
| `kullanici_rolleri` | Kullanıcı–rol eşleşmesi | 1 |
| `firmalar` | Firma adı, vergi numarası, şehir, yetenekler, kapora oranı, doğrulanma durumu | 1 |
| `dogrulama_basvurulari` | Vergi levhası, durum, ret gerekçesi | 1 |
| `kategoriler` | Ürün kategorileri | 1 |
| `gonderiler` | Üç türde ilan, görünürlük, adet, durum | 1 |
| `gonderi_parcalari` | Üretim talebinin parçaları | 1 |
| `stok_urunleri`, `fiyat_kademeleri` | Toptancı kataloğu ve adede göre fiyat | 1 |
| `teklifler` | Fiyat, en az adet, süre, numune, kalıp maliyeti, durum | 1 |
| `anlasmalar` | Kabul edilen teklif, taraflar, sabitlenen kapora oranı, durum | 1 |
| `anlasma_olaylari` | Durum geçişlerinin değişmez kaydı | 1 |
| `kapora_kayitlari` | Gönderim kaydı, dekont, onay | 1 |
| `sohbetler`, `mesajlar` | Teklif ve anlaşma bazlı yazışma | 1 |
| `bildirimler` | Uygulama içi bildirim | 1 |
| `puanlar` | Karşılıklı değerlendirme | 1 |
| `itirazlar` | Anlaşmazlık, yanıt, gerekçeli karar | 1 |
| `islem_kaydi` | Yönetici ve güvenlik olaylarının değişmez kaydı | 1 |
| `ai_kullanimi` | Kota ve maliyet takibi | 6 |

Tablolar Faz 1'de açılır; ekranları ilgili fazda yazılır.

## Sabit değerler

| Ad | Değerler |
|---|---|
| Gönderi türü | `uretim_talebi`, `toptan_alim`, `stok_ilani` |
| Görünürlük | `herkes`, `dogrulanmis` |
| Teklif durumu | `beklemede`, `kabul`, `ret`, `geri_cekildi`, `suresi_doldu` |
| Başvuru durumu | `beklemede`, `onaylandi`, `reddedildi` |
| Kapora oranı | 10, 30, 50 |

## Anlaşma durumları

| Durum | Sonraki durum | Geçişi yapan |
|---|---|---|
| `anlasildi` | `kapora_gonderildi` | Alıcı |
| `kapora_gonderildi` | `kapora_onaylandi` | Üretici |
| `kapora_onaylandi` | `numune_gonderildi` (numune yoksa `uretimde`) | Üretici |
| `numune_gonderildi` | `numune_onaylandi` | Alıcı |
| `numune_onaylandi` | `uretimde` | Üretici |
| `uretimde` | `teslim_edildi` | Üretici |
| `teslim_edildi` | `tamamlandi` | Alıcı |

Yan dallar: `iptal` ve `itirazda`. Toptan alımda "üretici" yerine toptancı geçer. Geçişler yalnızca sunucudaki işlevle yapılır.

## Sayfa haritası

| Adres | Sayfa | Erişim | Faz |
|---|---|---|---|
| `/` | Tanıtım | Herkes | 2 |
| `/giris`, `/kayit`, `/parola-sifirla` | Kimlik | Oturumsuz | 1 |
| `/profil` | Profil ve firma bilgileri | Oturumlu | 1 |
| `/dogrulama` | Doğrulama başvurusu | Üretici, toptancı | 1 |
| `/akis` | Akış, arama, filtre | Herkes (görünürlüğe göre) | 2 |
| `/gonderi/yeni`, `/gonderi/[id]` | İlan açma ve ayrıntı | Oturumlu / görünürlüğe göre | 2 |
| `/stok`, `/stok/[id]` | Toptan stok kataloğu | Herkes; düzenleme toptancı | 2 |
| `/gonderi/[id]/teklifler` | Karşılaştırma tablosu | Talep sahibi | 3 |
| `/tekliflerim` | Verilen teklifler | Üretici, toptancı | 3 |
| `/anlasmalar`, `/anlasmalar/[id]` | Siparişler ve adım çubuğu | Taraflar | 4 |
| `/mesajlar`, `/bildirimler` | Yazışma ve bildirimler | Oturumlu | 4 |
| `/firma/[id]` | Firma profili, puanlar | Herkes | 5 |
| `/yonetim` | Başvuru, ilan, kullanıcı, itiraz, işlem kaydı | Yönetici | 1 ve 5 |

## Ortak davranış

- Sunucu işlemi sırası: oturum → Zod → yetki → işlem → kayıt → sonuç.
- İşlemler hata fırlatmak yerine `{ tamam: true, veri }` ya da `{ tamam: false, hata, alanHatalari? }` döndürür.
- Platform para tutmaz; yalnızca kapora kaydı ve dekont saklanır.
- Dört ilkenin ayrıntısı `.cursor/rules/` altındadır.
