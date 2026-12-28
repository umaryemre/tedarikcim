# Ortak Sözleşme

Bütün geliştirme oturumlarının paylaştığı kısa bağlam. Kod tabanını taramak yerine bu dosya okunur. En fazla ~200 satır tutulur.

**Durum:** Veri modeli (Faz 2) ile kimlik, profil, doğrulama (Faz 3), akış ve ilan ekranları (Faz 4), arama ve stok kataloğu (Faz 5), teklif (Faz 6), sipariş (Faz 7), mesajlaşma ve bildirim (Faz 8), puan ve itiraz (Faz 9), yönetici paneli (Faz 10), yapay zekâ önerileri (Faz 11), benzerlik araması ve eşleştirme (Faz 12), güvenlik ve performans denetimi (Faz 13), uçtan uca testler (Faz 14) ve yayına hazırlık (Faz 15) depoda ve yerelde çalışır. Bu dosya hedef yapıyı tarif eder. Bugün depoda olanlar [KOD_HARITASI.md](KOD_HARITASI.md) dosyasındadır. Tablo ve sayfalar ilgili fazda oluşturulur; sapma olursa önce bu dosya güncellenir.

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
│   ├── ortak/            her modülün kullandığı durumlar: boş, yükleniyor, hata
│   └── <modul>/          modüle özgü bileşenler (gonderi, teklif, anlasma…)
└── lib/
    ├── supabase/         sunucu ve tarayıcı istemcileri, üretilen türler
    ├── yetki/            oturum ve rol kontrolü, menü, hız sınırı
    ├── form/             işlem sonucu ve alan hatası biçimi
    └── <modul>/          sema.ts, sorgular.ts, islemler.ts, kurallar.ts
supabase/
├── config.jsonc          yerel servis ayarları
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
| `profiller` | Kullanıcı adı ve iletişim bilgisi (`auth.users` ile bire bir) | 2 |
| `kullanici_rolleri` | Kullanıcı–rol eşleşmesi | 2 |
| `firmalar` | Firma adı, şehir, yetenekler, kapora oranı, doğrulanma durumu; puan ortalamaları, puan ve tamamlanan iş sayısı | 2, 9 |
| `dogrulama_basvurulari` | Vergi levhası, durum, ret gerekçesi | 2 |
| `kategoriler` | Ürün kategorileri | 2 |
| `gonderiler` | Üç türde ilan, görünürlük, adet, durum | 2 |
| `gonderi_parcalari` | Üretim talebinin parçaları | 2 |
| `gonderi_gorselleri` | İlan görsellerinin depo yolu ve sırası (en fazla 5) | 4 |
| `stok_urunleri`, `fiyat_kademeleri` | Toptancı kataloğu ve adede göre fiyat | 2 |
| `teklifler` | Kapsam (tamamı ya da parça), fiyat, en az adet, süre, numune, kalıp, geçerlilik, durum, ret nedeni | 2, 6 |
| `anlasmalar` | Kabul edilen teklif, taraflar, talep metninin kopyası, sabitlenen kapora oranı ve tutarı, durum, sıranın kimde olduğu | 2, 7 |
| `anlasma_olaylari` | Durum geçişlerinin değişmez kaydı | 2 |
| `kapora_kayitlari` | Gönderim kaydı, dekont, onay | 2 |
| `sohbetler`, `mesajlar` | Teklif başına tek sohbet (kabulde anlaşmaya bağlanır), başlık ve taraf adlarının kopyası, son mesaj zamanı; mesajlar | 2, 8 |
| `bildirimler` | Uygulama içi bildirim: tür, ilgili kaydın adı, ayrıntı, bağlantı, okundu | 2, 8 |
| `teklif_istekleri` | Talep sahibinin firma sayfasından istediği teklif: talep, firma (çift başına tek satır) | Firmaya ulaşma |
| `puanlar` | Karşılıklı değerlendirme: ölçütler, ortalaması, yorum, açılıp açılmadığı | 2, 9 |
| `itirazlar` | Neden, açıklama, yanıt, ekler, karar sonucu ve gerekçesi | 2, 9 |
| `ilan_sikayetleri` | İlan şikâyeti: neden, açıklama, durum, karar gerekçesi | 10 |
| `islem_kaydi` | Yönetici ve güvenlik olaylarının değişmez kaydı: yapan, işlem, ilgili kayıt, gerekçe | 2, 10 |
| `hiz_sinirlari` | Giriş, kayıt, parola, başvuru, ilan, mesaj ve benzeri deneme sayaçları (özetlenmiş anahtar) | 3 |
| `ai_kullanimi` | Öneri isteği: işlem (`talep`, `parca`), model, durum (`basladi`, `tamam`, `hata`, `iptal`), token sayıları; metin saklanmaz | 11 |
| `arama_kayitlari` | Aranan metin ve vektörü: firmanın tanıtım cümlesi ve yeteneği, ürün, talep, talebin parçası | 12 |

Faz sütunu tablonun açıldığı fazdır; ekranları ilgili fazda yazılır.

## Sabit değerler

| Ad | Değerler |
|---|---|
| Gönderi türü | `uretim_talebi`, `toptan_alim`, `stok_ilani` |
| Görünürlük | `herkes`, `dogrulanmis` |
| Teklif durumu | `beklemede`, `kabul`, `ret`, `geri_cekildi`, `suresi_doldu` |
| Başvuru durumu | `beklemede`, `onaylandi`, `reddedildi` |
| Gönderi durumu | `yayinda`, `kapandi`, `kaldirildi` |
| İtiraz durumu | `acik`, `yanitlandi`, `karara_baglandi` |
| İtiraz nedeni | `kapora`, `gecikme`, `kalite`, `eksik_teslim`, `iletisim`, `diger` |
| İtiraz sonucu | `surdur`, `iptal`, `tamamlandi` |
| Şikâyet nedeni | `yaniltici`, `yasak_urun`, `iletisim_bilgisi`, `mukerrer`, `diger` |
| Şikâyet durumu | `yeni`, `hakli`, `yersiz` |
| Puan süresi | Sipariş tamamlandıktan sonra 14 gün |
| Kapora oranı | 10, 30, 50 |

## Anlaşma durumları

| Durum | Sonraki durum | Geçişi yapan |
|---|---|---|
| `anlasildi` | `kapora_gonderildi` | Alıcı |
| `kapora_gonderildi` | `kapora_onaylandi` | Üretici |
| `kapora_onaylandi` | `numune_gonderildi` (numune yoksa `uretimde`) | Üretici |
| `kapora_gonderildi` | `anlasildi` ("ulaşmadı", gerekçeli) | Üretici |
| `numune_gonderildi` | `numune_onaylandi` | Alıcı |
| `numune_gonderildi` | `kapora_onaylandi` (düzeltme isteği, gerekçeli) | Alıcı |
| `numune_onaylandi` | `uretimde` | Üretici |
| `uretimde` | `teslim_edildi` | Üretici |
| `teslim_edildi` | `tamamlandi` | Alıcı |

Yan dallar (ikisi de gerekçeli):

- `iptal`: çıkışı yoktur. Taraflar yalnızca `anlasildi` durumundan. Alıcı her zaman; üretici, alıcı hiç kapora bildirmediyse.
- `itirazda`: `kapora_gonderildi` ile `teslim_edildi` arasındaki her durumdan iki taraf; `anlasildi` durumundan yalnızca daha önce kapora bildirildiyse.
- `itirazda` durumundan yalnızca yönetici kararıyla çıkılır: `surdur` (itirazdan önceki adıma döner), `iptal` ya da `tamamlandi`.

Toptan alımda "üretici" yerine toptancı geçer. Geçişler yalnızca sunucudaki işlevle yapılır.

## Veri modeli ve yetki (Faz 2)

Geçişler `supabase/migrations/` altındadır; Türkçe etiketler `src/lib/etiketler.ts`, üretilen türler `src/lib/supabase/veritabani.ts` (`npm run db:tipler`).

| Tablo grubu | Okuma | Yazma (istemciden) |
|---|---|---|
| `kategoriler`, `firmalar`, `puanlar` | Herkes (puanda yalnızca açılmış olan) | Firmayı sahibi; puanı tamamlanan anlaşmanın tarafı; kategori yalnızca sunucudan |
| `gonderiler`, `gonderi_parcalari`, `gonderi_gorselleri` | Yayındaki ve görünürlüğüne uyan; teklif veren kapansa da; sahibi hepsini | Talebi alıcı, stok ilanını toptancı açar; sahibi düzenler (yöneticinin kaldırdığını düzenleyemez, silemez). Yönetici yalnızca `ilan_kaldir()` ile kaldırır |
| `stok_urunleri`, `fiyat_kademeleri` | Aktif olanlar herkese; sahibi hepsini | Toptancı (sahibi) |
| `teklifler` | Veren, ilan sahibi, yönetici | Üretim talebine üretici, toptan alıma toptancı verir; bekleyeni düzenler ya da geri çeker. Kararı ilan sahibi işlevle verir |
| `anlasmalar`, `anlasma_olaylari`, `sohbetler`, `bildirimler` | Taraflar (bildirimde sahibi); anlaşma ve olayları yönetici de | **Yalnızca sunucu** (anlaşmada Faz 7 işlevleri); bildirimde sahibi `okundu` işaretler |
| `teklif_istekleri` | Talebin sahibi ve firmanın sahibi | **Yalnızca** `teklif_iste()` |
| `kapora_kayitlari`, `mesajlar`, `itirazlar` | Taraflar; kapora ve itirazı yönetici de. Mesajı yönetici yalnızca itiraz işleviyle okur (Faz 9) | Alıcı kayıt girer; taraf mesaj yazar; taraf itiraz açar, karşı taraf yanıtlar, yönetici karar verir |
| `profiller`, `kullanici_rolleri`, `dogrulama_basvurulari` | Sahibi, yönetici | Sahibi (yalnızca ad, telefon; `yonetici` dışı rol); başvuruyu yönetici karara bağlar |
| `ilan_sikayetleri` | Şikâyet eden, yönetici | Oturumlu kullanıcı, gördüğü ve kendisinin olmayan yayındaki ilanı şikâyet eder; kararı yönetici işlevle verir |
| `islem_kaydi` | Yönetici | Yalnızca tetikleyiciler ve işlevler; değişmez |
| `hiz_sinirlari`, `arama_kayitlari` | Yalnızca sunucu | **Yalnızca sunucu** (`service_role`); arama kaydını tetikleyiciler yazar |

Kurallar:

- Yetkisiz sütun yazılamaz: `firmalar.dogrulandi`, puan ve sayaç sütunları, `anlasmalar.durum`, `kapora_kayitlari.onaylandi` için istemciye sütun yetkisi verilmez. Rozet yalnızca yönetici başvuruyu onaylayınca tetikleyiciyle verilir.
- Teklifin kabulü ve reddi, yetkiyi `auth.uid()` ile kendi içinde denetleyen `security definer` işlevlerdedir ve kullanıcının oturumuyla çağrılır (Faz 6). Anlaşma geçişleri ve kapora onayı da bu kalıptadır (Faz 7); sohbet açma da böyledir, bildirimi tetikleyiciler yazar (Faz 8).
- `anlasma_olaylari` ve `islem_kaydi` doğrudan güncellenmez ve silinmez (`service_role` dahil). `anlasma_olaylari` yalnızca üst anlaşmanın silinmesiyle zincirleme silinir.
- Yardımcı işlevler: `yonetici_mi()`, `rol_var_mi(rol)`, `dogrulanmis_mi()`; yalnızca oturumdaki kullanıcıyı sorgular, `security definer` ve boş `search_path`. `rls_eksik_tablolar()` yalnızca `service_role` içindir, boş dönmelidir.
- Dosya depoları: `vergi-levhalari`, `dekontlar` ve `itiraz-ekleri` özel, `urun-gorselleri` herkese açık okuma, `gonderi-gorselleri` özel ve istemciye tümüyle kapalı; PDF/JPG/PNG (görselde PDF yok), en fazla 5 MB. Yol: `<kullanici_id>/…`; dekontta ve itiraz ekinde `<kullanici_id>/<anlasma_id>/…`.
- Kısıt adları `<tablo>_<kural>` biçimindedir; `kisitIletisi()` hata iletisinden Türkçe iletiyi üretir.
- Kayıtta `raw_user_meta_data.roller` (dizi) ya da `rol` yalnızca `alici`, `uretici`, `toptanci` taşıyabilir; `yonetici` yalnızca sunucudan verilir.

## Kimlik ve yetki (Faz 3)

- Oturum `oturumOku()` ile okunur (istek başına bir kez; kullanıcı ve roller veritabanından). Sayfada `oturumIste(yol)`, rol için `rolVarMi(oturum, ...)`. `src/proxy.ts` yalnızca çerezi yeniler ve oturumsuzu `/giris`e gönderir; yetki denetimi değildir. Yeni korunan adres `KORUNAN_YOLLAR` listesine eklenir.
- Oturum okuyan bileşen `<Suspense>` içinde durur; aksi halde derleme hata verir.
- Menü `menuOgeleri(roller)` işlevinden gelir; yeni sayfa menüye kendi fazında eklenir.
- `sunucuIstemcisi()` kullanıcının yetkisiyle çalışır ve varsayılandır. `yonetimIstemcisi()` RLS'yi aşar; yalnızca kullanıcıya yetki verilmeyen işte, yetki kodda denetlenerek kullanılır.
- Hız sınırı `const bekle = await hizSiniri(eylem, kisi); if (bekle) return bekle;` kalıbıyla denetlenir; dönen sonuç ne kadar bekleneceğini söyler. Kişi ve (Vercel'de) IP başına sayılır; yeni eylem `SINIRLAR` tablosuna eklenir.
- Form: `IslemFormu` + `MetinAlani`, `UzunMetinAlani`, `SecimAlani`, `SecenekGrubu`. İşlem imzası `(onceki, FormData) => Promise<Sonuc>`; aynı Zod şeması tarayıcıda ve sunucuda çalışır.
- E-posta onayı açıktır; onay ve sıfırlama bağlantıları `/onay` sayfasında düğmeyle tüketilir. Kayıt ve sıfırlama yanıtı e-postanın kayıtlı olup olmadığını söylemez.
- Vergi numarası (VKN ya da TCKN) sağlama basamağı hem `vergiNoGecerli()` hem veritabanında denetlenir. Vergi levhası `/dogrulama/levha/[id]` adresinden, 60 saniyelik imzalı bağlantıyla açılır.
- Firma adı, başvuru incelenirken ve rozet alındıktan sonra kullanıcı tarafından değiştirilemez.

## Akış ve ilanlar (Faz 4)

- Görünürlük yalnızca RLS'tedir; `akisSayfasi(istemci, { imlec, sahipId, … })` verilen istemcinin yetkisiyle okur. Arama ve filtreler de bu sorgudadır.
- İmleç `<olusturulma>_<id>` biçimindedir (`imlecOku`, `imlecYaz`); sayfa başına 20 ilan.
- İlan `gonderi_ac()` ve `gonderi_duzenle()` işlevleriyle parçaları ve görselleriyle tek işlemde yazılır; ikisi de kullanıcının yetkisiyle çalışır. Düzenlemede kalan parçanın kimliği korunur (Faz 6'daki parça bazlı teklif için). Tür değişmez.
- Kapalı ilanı yalnızca sahibi, ilana teklif vermiş firma ve yönetici görür; kaldırılanı teklif veren de göremez. Göremeyen herkes "İlan bulunamadı" ekranını görür; ilanın varlığı belli edilmez.
- İlanın firması `firma(ad, dogrulandi)` hesaplanan ilişkisiyle tek sorguda gelir; firması olmayan sahipte `null` olur.
- Görseller tarayıcıda uzun kenarı 1600 px olacak biçimde küçültülür, içeriği sunucuda denetlenir. Yalnızca `gorselAdresi(yol)` ile, 1 saatlik imzalı bağlantıyla açılır; `yol` RLS altında okunan satırdan gelmelidir.
- İlan açma saatte 20 ile sınırlıdır: hem sunucu işleminde hem veritabanında (`PT429`, bkz. Denetim).
- Formda yinelenen satırın hatası `alan.sıra` anahtarındadır (`parca_ad.1`); alan bileşenine `hataAdi` ile verilir.

## Arama ve stok (Faz 5)

- Filtre adres çubuğundadır: `ara`, `tur`, `kategori` (slug), `dogrulanmis=1`, `imlec`. `filtreOku` ve `filtreAdresi` dışında yerde çözülmez; geçersiz değer yok sayılır.
- Arama `gonderi_ara(p_metin)` ile yapılır: bütün sözcükler aranır, sözcük başından eşleşir, büyük/küçük harf Türkçedir (`kil`, `kıl` bulmaz; `ip65`, `IP65` bulur).
- `gonderi_ara_kimlikler()` metin dizinini kullanabilmek için `security definer`dır ve ilanın okuma kuralını kendi içinde yineler. **`gonderiler` okuma kuralı değişirse bu işlev de değişir.** Sonuç ve sayı ayrıca RLS'ten geçer.
- Fiyat kademesi yalnızca başladığı adedi taşır; bir sonraki kademeye kadar geçerlidir. İlk kademenin adedi **en az sipariş adedidir**, ayrı sütunu yoktur. Adet arttıkça fiyat artamaz: hem Zod'da hem veritabanında (`fiyat_kademeleri_fiyat_artamaz`).
- Geçerli fiyat yalnızca `gecerliBirimFiyat(kademeler, adet)` ile hesaplanır.
- Ürün `stok_urunu_kaydet()` ile kademeleriyle tek işlemde yazılır; en fazla 10 kademe. Ürün silinmez, `aktif = false` ile katalogdan kaldırılır. Yöneticinin kaldırdığı ürün (`kaldirilma`) düzenlenemez ve geri konamaz.
- Ürünün tek görseli herkese açık `urun-gorselleri` deposundadır; yol, sahibinin klasöründe olmalıdır.
- Birimler `BIRIMLER` listesindedir. Para ekranda `paraYaz(kurus)` ile yazılır.

## Teklif (Faz 6)

- Kapsam: `parca_id` boşsa talebin tamamı, doluysa tek parça. Aynı kapsama bir firma tek bekleyen teklif verir; kapsam düzenlemede değişmez.
- `kalip_maliyeti_kurus` ve `numune_ucreti_kurus` boşsa "Belirtilmedi", sıfırsa "yok/ücretsiz" demektir. Toplam yalnızca `toplamMaliyet(teklif, adet)` ile hesaplanır; adet, kapsamın adedidir.
- Süresi geçen teklif veritabanında `beklemede` kalır; ekranda durum `gecerliDurum()` ile okunur. `suresi_doldu` yalnızca başka teklif kabul edilirken yazılır. Firma tarihi uzatarak teklifi yeniler.
- `teklif_kabul(p_teklif_id, p_surum)` ilan satırını kilitler, anlaşmayı ve ilk olayı açar, aynı kapsamın bekleyenlerini kapatır. `p_surum`, alıcının gördüğü `guncellenme` değeridir; teklif değiştiyse kabul olmaz. Hata kodları `TK001`–`TK005`.
- Tamamı ya da bütün parçalar için anlaşma yapılınca ilan kapanır ve yeniden açılamaz. Parça anlaşması varken "tamamı" kapsamı kabul edilemez ve yeni teklif almaz. `iptal` edilen anlaşma kapsamı yeniden açar.
- Bekleyen teklif ya da süren anlaşma varken o kapsamın adedi değişmez; iptal kilidi açar. Geçerli bekleyen teklif varken açıklama ve parçalar da değişmez, başlık değişebilir. Teklif almış parça ve üzerinden yazışılmış ilan silinmez.
- Kapora oranı teklif verilirken ve düzenlenirken firmadan `teklifler.kapora_orani` sütununa kopyalanır; kabul onu kullanır. Firması olmayan hesapta %30.

## Sipariş (Faz 7)

- Geçiş kuralının kaynağı veritabanındaki `anlasma_gecisleri()` tablosudur. Ekran `kurallar.ts` içindeki `GECISLER` kopyasını okur; yetki testi ikisini karşılaştırır. **Biri değişirse öteki de değişir.**
- `anlasma_ilerlet(p_anlasma_id, p_yeni, p_surum, p_aciklama)` ve `kapora_gonder(p_anlasma_id, p_surum, p_gonderim_tarihi, p_dekont_yolu)` anlaşmayı kilitler, durumu değiştirir ve olayı tek işlemde yazar. `p_surum`, ekrandaki `guncellenme` değeridir. Hata kodları: `42501`, `AN001` değişmiş, `AN002` geçiş yok, `AN003` gerekçe eksik. Dekont, çağrıdan önce depoya yüklenmiş olmalıdır.
- Kapora tutarı `kapora_tutari_kurus` sütunundan okunur, başka yerde hesaplanmaz: toplam (fiyat × adet + kalıp + numune) × oran.
- Sıranın kimde olduğu `sira_kimde` sütunundadır; biten ve duran siparişte boştur.
- İlan başlığı, açıklaması, parça ve taraf adları anlaşma açılırken kopyalanır (`anlasmalar_kopya`); ekran ilandan değil anlaşmadan okur.
- `kapora_kayitlari` ve `itirazlar` satırı yalnızca `olay_id` doluysa siparişin parçasıdır. Doğrudan eklenen satır yok sayılır; itiraz sorguları da buna göre süzer.
- Dekont `/anlasmalar/[id]/dekont/[kayit]` adresinden 60 saniyelik bağlantıyla açılır. Yönetici, kayda bağlı dekontu yalnızca itiraz varsa açar (depo kuralı).

## Mesajlaşma ve bildirim (Faz 8)

- Bir teklifin tek sohbeti vardır; `sohbet_ac(p_teklif_id)` açar ya da var olanı döndürür (`42501` taraf değil, `SH001` kapanmış teklif). Teklif kabul edilince aynı sohbetin `anlasma_id` alanı dolar. Mesajsız sohbet listede görünmez.
- Anlaşma yokken telefon ve IBAN kayıttan önce `[gizlendi]` olur. Kalıplar hem `iletisimMaskele()` hem veritabanındaki `iletisim_maskele()` içindedir; yetki testi ikisini karşılaştırır. **Biri değişirse öteki de değişir.** API'ye doğrudan yazılan mesaj da tetikleyiciyle gizlenir.
- Mesajın kimliğini tarayıcı üretir; aynı kimlikle yeniden gönderilen mesaj ikinci kez yazılmaz. Sınır: dakikada 30 mesaj (sunucuda ve veritabanında, `PT429`).
- Mesajlar sondan başa 50'şer okunur (`mesajSayfasi`); sohbet, bildirim ve anlaşma listeleri aynı imleç biçimini kullanır.
- Canlı veri `postgres_changes` ile gelir; yayında yalnızca `mesajlar` ve `bildirimler` vardır ve her satır dinleyenin RLS kuralından geçer. Sohbet kanalı yalnızca sohbet sayfası açıkken, bildirim kanalı oturum açıkken dinlenir. **Bu iki tablonun okuma kuralı değişirse canlı yayın da değişir.**
- Bildirimi doğuran kayıtla aynı işlemde tetikleyici yazar: `yeni_teklif`, `teklif_ret`, `teklif_kabul`, `yeni_mesaj` ve anlaşma durumunun adı (`kapora_ulasmadi`, `numune_duzeltme` ayrı). Ekran metni `bildirimMetni(tur)` ile gelir. `anlasma_olaylari` satırı, onu yapmayan tarafa kendiliğinden bildirilir; yapan taraf değilse ikisine de.
- Okunmamış mesajlar için sohbet başına tek bildirim tutulur. Sohbet açılınca mesajlar ve bildirimi okundu olur.
- **Firmaya ulaşma:** `firma_talep_turleri(p_firma_id)` firmanın teklif verebileceği türleri döndürür; boşsa firmaya ulaşılamaz (askıda, üretici/toptancı değil, kendi firması). `teklif_iste(p_gonderi_id, p_firma_id)` isteği yazar, firmaya `teklif_istegi` bildirimi gider (`42501`, `TI001` talep kapalı ya da tür uymuyor, `TI002` firma talebi göremez; günde 30 istek).
- Doğrudan sohbet teklife bağlı değildir: `sohbetler.firma_id` doludur, `firma_sohbeti_ac(p_firma_id)` açar ya da var olanı döndürür. Anlaşmaya bağlanmaz, numaralar hep gizlenir. Karşı taraf yanıtlayana kadar en fazla 5 mesaj (`MS001`), günde en fazla 20 yeni firma.

## Puan ve itiraz (Faz 9)

Puan:

- Alıcı firmaya kalite, zamanında teslim ve iletişim; firma alıcıya ödeme ve iletişim puanı verir. `puan`, ölçütlerin ortalamasıdır ve tetikleyici hesaplar.
- Yalnızca `tamamlandi` durumunda, taraf başına bir kez, `anlasmalar.puan_bitis` anına kadar verilir. Hata kodları: `42501` taraf değil ya da tamamlanmamış, `23505` ikinci puan, `PU001` süre doldu.
- İki taraf da verince ikisi birlikte açılır (`acik`). Tek kalan puanı, süre dolunca `suresi-dolan-puanlari-ac` işi (`pg_cron`, 10 dakikada bir) açar. **Bu iş çalışmazsa tek kalan puan gizli kalır.**
- Kapalı puanı yalnızca veren görür: `anlasma_puanlari(p_anlasma_id)`. `anlasma_id` ve `puanlayan_id` sütunları istemciye kapalıdır; profilde ad değil sıfat yazar.
- Ortalamalar ve `tamamlanan_is_sayisi` firmada saklanır; yalnızca `firma_istatistigini_yenile()` yazar. Aynı hesabın saf hali `firmaOrtalamalari()` içindedir; yetki testi ikisini karşılaştırır.
- Yorumdaki telefon ve IBAN gizlenir.

İtiraz:

- `itiraz_ac(p_anlasma_id, p_surum, p_neden, p_aciklama, p_ek_yolu)`, `itiraz_yanitla(p_itiraz_id, p_yanit, p_ek_yolu)`, `itiraz_karar_ver(p_itiraz_id, p_sonuc, p_gerekce)`. Ek hata kodu: `IT001` itiraz zaten yanıtlanmış ya da karara bağlanmış.
- Yanıt ve karar birer kez yazılır. Ek dosya itirazdan önce yüklenmiş olmalıdır. Yönetici, tarafı olduğu anlaşmanın itirazına karar veremez. Tabloya doğrudan yazılan yanıt ve karar reddedilir.
- Karar `anlasma_olaylari` satırı yazar; bildirimi iki tarafa oradan gider (`itiraz_surdur`, `itiraz_iptal`, `itiraz_tamamlandi`). Yanıt itirazı açana bildirilir (`itiraz_yaniti`).
- Yönetici yazışmayı yalnızca `itiraz_yazismasi()` ile, yalnızca itiraz açılmış anlaşmada okur; her çağrı `islem_kaydi` tablosuna `yazisma_okundu` olarak yazılır. **Yönetici `sohbetler` ve `mesajlar` tablolarını doğrudan okuyamaz.**
- Ekler `/anlasmalar/[id]/itiraz-eki/[kayit]` adresinden (`?belge=yanit`) 60 saniyelik bağlantıyla açılır.

## Yönetici paneli (Faz 10)

- Yönetici kararı yalnızca kayda geçen yoldan verilir: `ilan_kaldir(p_gonderi_id, p_gerekce)`, `sikayetleri_yersiz_bul(p_gonderi_id, p_son, p_gerekce)`, `urun_kaldir(p_urun_id, p_gerekce)`, `hesap_askisi(p_kullanici_id, p_askida, p_gerekce)`, `itiraz_karar_ver(…)` ve başvuru satırının güncellenmesi. Hepsi `islem_kaydi.gerekce` yazar. Hata kodları: `42501` yetki, `YN001` kayıt bu arada değişmiş, `AN003` gerekçe 10 karakterden kısa.
- **Yeni bir `islem_kaydi.eylem` değeri `EYLEM_ETIKETI` tablosuna da eklenir** (yetki testi denetler).
- Yöneticinin ilan, ürün, kategori ve rol tablolarını doğrudan değiştirme ve silme yetkisi yoktur; `yonetici` rolünü yalnızca sunucu verir ve alır. Şikâyet edilmiş ya da kaldırılmış ilanı sahibi silemez.
- Kaldırılan ilan geri açılamaz. Bekleyen şikâyetler `hakli` olur, bekleyen teklifler reddedilir; yapılmış anlaşmalar sürer.
- Askıdaki hesap (`profiller.askiya_alinma`) oturum açar ve okur, hiçbir şey yazamaz (`AH001`). Engel, istemcinin yazabildiği her tabloda `askida_engelle` tetikleyicisi ve depodaki kısıtlayıcı kurallardır. **Yeni tablo açan geçiş bu tetikleyiciyi ekler;** `askida_eksik_tablolar()` boş dönmelidir.
- Yazma yapan sunucu işlemi `oturumOku()` değil `islemOturumu()` çağırır; askıda hata fırlatır, `hatayiYaz()` bunu kullanıcıya anlatan iletiye çevirir.
- Askıdaki hesabın ilanları ve ürünleri `sahip_askida` sütunuyla gizlenir; teklifi kabul edilemez (`TK006`). Yönetici hesabı askıya alınamaz.
- Yönetim listeleri `YonetimTablosu` ve `ListeGezinme` bileşenlerini kullanır; karar, satırın ayrıntı sayfasında verilir. Yeni sayfa `YONETIM_MENUSU` listesine eklenir ve yöneticiliği kendisi denetler; `src/app/yonetim/erisim.test.tsx` klasördeki her sayfayı sınar.

## Yapay zekâ (Faz 11)

- Öneri uçları `POST /api/ai/talep` ve `POST /api/ai/parca`; yalnızca alıcıya açıktır. Yeni uç `oneriYaniti(gorev, istek)` ile yazılır: oturum, rol, Zod, anahtar, hız sınırı (`ai`, 10 dakikada 10), günlük kota, sonra akış.
- İş, `Gorev` nesnesidir (`src/lib/ai/gorevler.ts`): sabit talimat, çıktı şeması, denetim ve ilerleme satırları. Uymayan yanıt bir kez yeniden istenir. Süre sınırı 45 saniyedir.
- Yanıt satır satır JSON'dur (`olaySemasi`): `ilerleme` (yalnızca tamamlanmış satırlar), `sonuc` (veri ve kalan hak), `hata`. Akıştan önceki ret `{ hata, kotaDoldu? }` ve uygun durum koduyla döner.
- Kullanıcı metni modele `kisiselVeriyiGizle()` ve `veriAlani()` işlevlerinden geçerek gider; sistem talimatına hiçbir zaman eklenmez. Modele araç verilmez.
- **Metinden çıkarılan değer, metne dayandığı denetlenmeden kullanıcıya gösterilmez** (`metindeGeciyor`, `alintiVar`); dayanmıyorsa boş bırakılır.
- Yapay zekâ veritabanına öneri yazmaz. Öneri forma aktarılır, kayıt kullanıcının "İlanı yayınla" demesiyle `gonderi_ac()` üzerinden yapılır. Parçanın malzemesi ve üretim yöntemi `gonderi_parcalari.aciklama` içinde `Malzeme:` ve `Üretim yöntemi:` satırlarıdır.
- Günlük hak `AI_GUNLUK_KOTA` (varsayılan 20), Türkiye saatiyle gece yarısı yenilenir. İptal ve token harcayan hata sayılır; servise hiç ulaşamayan istek sayılmaz.
- Sağlayıcı Venice API'dir (`api.venice.ai/api/v1`, OpenAI uyumlu). Yarıda kesilen akışta token sayısı gelmez; kabaca hesaplanıp yazılır.
- `VENICE_API_KEY` yoksa özellik kapalı görünür, form elle çalışır. `AI_SAGLAYICI=sahte` internete çıkmayan deneme sağlayıcısını açar; yayında yok sayılır.

## Benzerlik araması ve eşleştirme (Faz 12)

- Her aranan metin `arama_kayitlari` tablosunda bir satırdır; satırı kaynağının tetikleyicisi yazar. Tanıtım cümlelere bölünür. **Metin değişmedikçe satıra dokunulmaz, vektör yeniden hesaplanmaz.** Stok ilanı kayda girmez.
- Vektörü sunucu hesaplar: metni yazan işlem `vektorleriSonraTamamla()` çağırır; kalan kayıtlar sonraki aramada ya da `npm run ai:vektor` ile tamamlanır.
- Vektörü Venice'in `text-embedding-qwen3-8b` modeli hesaplar (`src/lib/ai/vektor-modeli.ts`). **Venice'e giden her metin `kisiselVeriyiGizle` işleminden geçer.** **Model, boyut ya da ön ek değişirse** yeni geçişte vektörler boşaltılır, `eslesme_esigi()` yeniden ölçülür (`docs/DEGERLENDIRME.md`).
- `firma_ara(p_metin, p_vektor, …)` herkese açık firma bilgisinde arar; `talep_onerileri(p_gonderi_id)` yalnızca ilan sahibine, `uygun_talepler()` yalnızca oturumdaki üretici ya da toptancıya satır döner.
- Bu işlevler `security definer`dır ve görünürlüğü `kayit_onerilebilir()` içinde yineler. **`gonderiler` ya da `stok_urunleri` okuma kuralı değişirse o da değişir.** Kartların bilgisi ayrıca RLS altında okunur.
- Puan = benzerlik + 0,15 × geçen sözcük oranı. Eşiğin altındaki ve en iyi puanın 0,65 katına ulaşamayan eşleşme gösterilmez; sonuç yoksa ekranda açıkça yazar.
- Servis kapalıysa (`VENICE_API_KEY` yok ya da `AI_VEKTOR=kapali`), 10 saniyede yanıt vermezse ya da `firma_ara` hız sınırı aşılırsa arama yalnızca sözcüklerle sürer ve ekranda söylenir. Kapalıyken “biraz sonra deneyin” denmez (`benzerlikAcik()`). Aranan metnin vektörü 30 gün saklanır (`unstable_cache`); geciken hesap arkada biter, aynı arama yinelenince hazırdır.
- Önerinin nedeni `oneri-nedeni.ts` ile, eşleşen metin aynen aktarılarak yazılır; dil modeli kullanılmaz. Her öneri kartı `OneriRozeti` ve `OneriNedeni` taşır.

## Denetim (Faz 13)

- API'ye doğrudan yazmayı `yazma_siniri('ad', 'sınır', 'saniye')` tetikleyicisi sınırlar. Sayaç `hiz_sinirlari` tablosundadır; satır silmek sınırı sıfırlamaz. **Kullanıcının sınırsız çoğaltabileceği yeni tabloya bu tetikleyici eklenir.**
- Sınır aşılınca hata kodu `PT429`, kalan saniye `details` alanındadır. `hatayiYaz()` bunu "… dakika sonra yeniden deneyin" iletisine çevirir.
- BEFORE tetikleyicisi RLS'ten ve uzunluk kısıtından önce çalışır: pahalı iş (düzenli ifade) yapan tetikleyici önce uzunluğu denetler.
- Güvenlik başlıkları `src/lib/yetki/guvenlik-basliklari.ts` içindedir. **Tarayıcının bağlanacağı yeni bir adres CSP'ye eklenir;** yoksa istek engellenir.
- Üst alan iki sabit satırdır (`HesapMenusu`, `UstMenu`); menü alt satıra kırılırsa sayfa kayar.
- Yeni tablo `tests/yetki/rol-matrisi.test.ts` içindeki üç listeden birine yazılır.

## Testler (Faz 14)

- Dört test katmanı: birim (`src/**/*.test.ts`, `npm test`), yetki (`tests/yetki/`, `npm run test:yetki`), uçtan uca (`e2e/`, `npm run test:e2e`) ve ölçüm (`tests/olcum/`).
- Uçtan uca test her zaman `e2e/duzenek.ts` içindeki `test` ile yazılır: `hesap()` örnek hesap açar ve test sonunda siler, `oturum()` ayrı çerezli oturum açar. Testler birbirinin verisine dayanmaz, paralel çalışır.
- Örnek hesaplar `…@e2e.tedarikcim.test` adresindedir; deneme hesapları (`demo.*`) giriş sınırına takılmamak için uçtan uca testte kullanılmaz.
- Testin sonunda tarayıcı konsolu denetlenir: hata, yakalanmamış istisna ya da 400 ve üstü yanıt testi düşürür. Bilerek üretilen hata `test.use({ beklenenHatalar: [/…/] })` ile tek bir düzenli ifadeyle yazılır.
- Öğeler rol ve erişilebilir adla bulunur (`getByRole`, `getByLabel`); sınıf adı ya da `data-*` seçici kullanılmaz. Erişilebilir adı olmayan öğe testte de bulunamaz.
- Yeni sayfa `e2e/ekranlar.spec.ts` içindeki ilgili role eklenir; üç genişlikte taşma, başlık, yazı boyutu ve axe denetiminden geçer.
- Form gönderiminde ağ koparsa `IslemFormu` hata ekranına düşmez, `BAGLANTI_YOK` iletisini gösterir. `proxy` sunucu işlemi isteklerini (`next-action` başlıklı POST) girişe yönlendirmez; oturumu işlem denetler.

## Yayın (Faz 15)

- Ortam değişkenlerinin tek listesi `src/lib/ortam/denetim.ts` (`ORTAM_DEGISKENLERI`) ve `.env.example`'dır. **Yeni değişken ikisine ve `docs/YAYIN.md` tablosuna birlikte eklenir.** Açılışta `src/instrumentation.ts` eksikleri adıyla günlüğe yazar; uygulamayı durdurmaz.
- Sitenin adresi yalnızca `siteAdresi()` ile alınır (`NEXT_PUBLIC_SITE_URL` → Vercel üretim adresi → localhost). Oturumsuz açık yeni sayfa `ACIK_SAYFALAR`'a, oturum isteyen yeni yol `GIZLI_YOLLAR`'a eklenir (`src/lib/site.test.ts` `KORUNAN_YOLLAR` ile karşılaştırır).
- `global-error.tsx` her sayfanın koduna girer: ağır bileşen ya da kütüphane eklenmez.
- Depoya girmeden önce `npm run guvenlik:gizli`; CI aynı taramayı bütün geçmişe yapar.
- Canlıya alma ve geri dönüş adımları `docs/YAYIN.md` içindedir.

## Canlı (Faz 16)

- **Tek adres:** `NEXT_PUBLIC_SITE_URL` https ise `src/proxy.ts` `www`/çıplak ikizinden ve `http`'den gelen isteği bu adrese 308 ile yönlendirir (`src/lib/yetki/kanonik.ts`). Yerelde ve önizleme adreslerinde yönlendirme yoktur.
- **Bölge:** Vercel işlevleri `fra1` (`vercel.json`), Supabase `eu-central-1`; ikisi aynı bölgede tutulur.
- **Tanıtım sürümü:** `NEXT_PUBLIC_ORNEK_VERI=1` iken her sayfanın üstünde `OrnekVeriUyarisi` şeridi görünür. Canlı örnek veri `seed.sql`'den `npm run canli:ornek-veri` ile üretilir: deneme yöneticisi yok, parola dosyada değil, firma adları "(Örnek)" ile biter. `seed.sql` değişirse üreteç hata verir; yeni değişikliğe göre güncellenir (`src/lib/yayin/canli-betikleri.test.ts`).
- **Canlıda yönetici** yalnızca gerçek hesapla, SQL ile atanır; canlı denetim `scripts/canli-denetim.sql`, duman testleri `npm run canli:duman` ve `npm run test:canli` (`e2e-canli/`). Canlı hesap bilgisi yalnızca ortam değişkeniyle verilir, depoya yazılmaz.
- Sürüm `package.json` → `1.0.0`; `main`'de `v1.0.0` etiketi.

## Örnek veri ve deneme hesapları

`npm run db:sifirla` geçişleri ve `supabase/seed.sql` dosyasını yükler: 50 üretici, 20 toptancı, 10 alıcı, 1 yönetici, 31 talep (biri dört parçalı "Elektrikli yükselen masa"), 60 teklif, 60 stok ürünü. Deneme hesapları yalnızca yereldir (`demo.alici`, `demo.uretici`, `demo.toptanci`, `demo.yonetici` @ornek.tedarikcim.test; parola `seed.sql` başında yazılıdır). Canlıda aynı örnek hesaplar `npm run canli:ornek-veri` çıktısıyla, `demo.yonetici` olmadan ve canlıya özel parolayla açılır (`docs/YAYIN.md` 3.3).

## Sayfa haritası

| Adres | Sayfa | Erişim | Faz |
|---|---|---|---|
| `/` | Tanıtım | Herkes | 1, 15 |
| `/kullanim-kosullari`, `/kvkk` | Kullanım koşulları, KVKK aydınlatma metni | Herkes | 15 |
| `/giris`, `/kayit` | Kimlik | Oturumsuz | 3 |
| `/parola-sifirla`, `/parola-sifirla/yeni`, `/onay` | Parola yenileme, e-posta bağlantısı | Herkes | 3 |
| `/profil` | Profil ve firma bilgileri | Oturumlu | 3 |
| `/dogrulama` | Doğrulama başvurusu | Üretici, toptancı | 3 |
| `/akis` | Akış, arama, filtre | Herkes (görünürlüğe göre) | 4–5 |
| `/akis?liste=uygun` | Firmaya uygun açık talepler | Üretici, toptancı | 12 |
| `/uretici-bul` | Ürünü anlatarak firma arama | Oturumlu | 12 |
| `/gonderi/yeni`, `/gonderi/[id]` | İlan açma ve ayrıntı | Alıcı, toptancı / görünürlüğe göre | 4 |
| `/gonderi/[id]/duzenle` | İlan düzenleme | İlan sahibi | 4 |
| `/stok`, `/stok/[id]` | Toptan stok kataloğu ve ürün ayrıntısı | Herkes | 5 |
| `/stok/yeni`, `/stok/[id]/duzenle` | Ürün ekleme, düzenleme | Toptancı / ürün sahibi | 5 |
| `/gonderi/[id]/teklifler` | Karşılaştırma tablosu | Talep sahibi | 6 |
| `/gonderi/[id]/teklifler/yeni` | Teklif verme | Uygun üretici / toptancı | 6 |
| `/tekliflerim`, `/tekliflerim/[id]/duzenle` | Verilen teklifler, düzenleme | Üretici, toptancı / teklif sahibi | 6 |
| `/anlasmalar`, `/anlasmalar/[id]` | Siparişler ve adım çubuğu | Taraflar | 7 |
| `/mesajlar`, `/bildirimler` | Yazışma ve bildirimler | Oturumlu | 8 |
| `/firma/[id]` | Firma profili, puanlar | Herkes | 9 |
| `/firma/[id]/teklif-iste` | Açık talep için firmadan teklif isteme; talep yoksa `/gonderi/yeni?firma=` | Alıcı | Firmaya ulaşma |
| `/yonetim` | Bekleyen işlerin özeti | Yönetici | 10 |
| `/yonetim/dogrulamalar`, `/yonetim/dogrulamalar/[id]` | Başvuru listesi; levha ve karar | Yönetici | 3, 10 |
| `/yonetim/itirazlar`, `/yonetim/itirazlar/[id]` | İtiraz listesi; dosyası ve kararı | Yönetici | 9 |
| `/yonetim/ilanlar`, `/yonetim/ilanlar/[id]` | İlan şikâyetleri; ilanın dosyası ve kararı | Yönetici | 10 |
| `/yonetim/kullanicilar`, `/yonetim/kullanicilar/[id]` | Kullanıcı arama; hesap askısı ve geçmişi | Yönetici | 10 |
| `/yonetim/islem-kaydi` | İşlem kaydı; kişi, işlem ve tarih filtresi | Yönetici | 10 |

## Ortak davranış

- Sunucu işlemi sırası: oturum → Zod → yetki → işlem → kayıt → sonuç.
- İşlemler hata fırlatmak yerine `{ tamam: true, veri }` ya da `{ tamam: false, hata, alanHatalari? }` döndürür.
- Boş, yükleniyor ve hata halleri `src/components/ortak/` bileşenleriyle gösterilir; modüle özel kopyası yazılmaz.
- Her geçiş yeni tabloda RLS'yi kendisi açar ve gereken rollere tablo başına açık `grant` yazar; yeni tablo API'ye kendiliğinden açılmaz (`service_role` dahil).
- Platform para tutmaz; yalnızca kapora kaydı ve dekont saklanır.
- Dört ilkenin ayrıntısı `.cursor/rules/` altındadır.
