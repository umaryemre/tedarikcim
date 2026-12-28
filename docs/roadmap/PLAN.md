# Tedarikçim — Ana Plan

Ürettirmek isteyenle üreticiyi, toptancıyla perakendeciyi buluşturan B2B platform.
Bu dosya ana plandır. Her fazın ayrıntısı ayrı dosyadadır (`docs/roadmap/faz-N.md`).

---

## 1. Kapsam (kararlaştırılan)

**Roller:** alıcı (ürettirmek ya da toptan almak isteyen), üretici, toptancı, yönetici. Bir hesap birden fazla rol taşıyabilir.

| Modül | İçerik |
|---|---|
| Akış | X benzeri akış. Gönderi türleri: üretim talebi, toptan alım talebi, toptan stok ilanı. Görünürlük: herkes ya da sadece doğrulanmış üretici/toptancı. Kategori, arama, filtre. |
| Toptan stok | Toptancının ürün kataloğu: stok adedi, en az sipariş adedi, kademeli fiyat. |
| Teklif | Bir talebe teklif: birim fiyat, en az adet, teslim süresi, numune (var/yok, ücreti), kalıp maliyeti, not. Parça bazlı teklif ("sadece plastik kısmı"). Teklif karşılaştırma tablosu. |
| Anlaşma ve sipariş | Teklif kabul edilince anlaşma oluşur. Durumlar: anlaşıldı → kapora gönderildi → kapora onaylandı → numune gönderildi → numune onaylandı → üretimde → teslim edildi → tamamlandı. İptal ve itiraz dalları. |
| Kapora | Platform para tutmaz. Üretici profilinde kapora oranını belirler (%10/30/50). Alıcı kaporayı doğrudan üreticiye gönderir, sisteme "gönderdim" kaydı ve dekont yükler, üretici "aldım" diye onaylar. |
| Mesajlaşma ve bildirim | Anlaşma ve teklif bazlı sohbet. Uygulama içi bildirim. Anlaşma öncesi mesajlarda telefon/IBAN maskeleme. |
| Puanlama | Yalnızca tamamlanmış anlaşmadan sonra, karşılıklı. Üretici: kalite, zamanında teslim, iletişim. Alıcı: ödeme, iletişim. Profilde tamamlanan iş sayısı. |
| Doğrulama | Vergi numarası biçim ve sağlama kontrolü + vergi levhası yükleme + yönetici onayı → "doğrulanmış" rozeti. Gerçek GİB sorgusu yok. |
| Anlaşmazlık | Taraf itiraz açar. Yönetici yazışmaları ve sipariş geçmişini okur, kararını gerekçesiyle yazar. |
| Yönetici paneli | Doğrulama başvuruları, ilan ve kullanıcı denetimi, itirazlar, işlem kaydı. |
| AI | (1) Serbest metni teknik istek formuna çevirme, eksikleri sorma. (2) Ürünü parçalara ayırma ve parça başına üretici önerme. (3) "Sistemde bunu üreten/satan var mı, benzeri var mı" araması. (4) Üreticiye uygun açık talepleri önerme. |

**Kapsam dışı:** gerçek ödeme altyapısı, kargo ve fatura entegrasyonu, mobil uygulama, gösterişli tasarım (sade ve temiz arayüz yeterli).

---

## 2. Teknoloji

Hız ve az kod için seçildi. Kesin sürüm numaraları Faz 0'da `npm view` ile sabitlenip `docs/TEKNOLOJILER.md` dosyasına yazılır (formun C-b maddesi).

| Katman | Seçim | Neden |
|---|---|---|
| Uygulama | Next.js (App Router) + TypeScript | Ön yüz ve sunucu tek projede |
| Veritabanı, kimlik, dosya, anlık mesaj | Supabase (PostgreSQL, Auth, Storage, Realtime, pgvector) | Beş ayrı işi hazır verir, satır düzeyi güvenlik (RLS) sunar |
| Arayüz | Tailwind + shadcn/ui | Tasarım emeği gerektirmeden düzgün görünüm |
| Doğrulama | Zod | Her form ve sunucu işleminde girdi kontrolü |
| AI | Venice API üzerinden Claude modelleri (ucuz işler `claude-haiku-5-5`, parça ayırma `claude-sonnet-5-5`), model adı `.env` içinde | Maliyet kontrolü |
| Test | Vitest (iş mantığı) + Playwright (uçtan uca, az sayıda) | Sadece kritik akışlar |
| Yayın | Vercel + Supabase, kendi alan adı | SSL otomatik, formun F maddesi |

---

## 3. Çalışma düzeni (token dostu, hızlı)

### Kim ne yapar

| Katman | Model | Görev |
|---|---|---|
| Beyin | Fable (yönetici oturum), hızlı mod **kapalı** | Faz dosyalarını yazar, oturumları başlatır, raporları okur, karar verir. Kod yazmaz, kod okumaz. |
| Faz oturumu | Opus 5.5, efor medium ya da high, hızlı mod **her zaman açık** | Her faz ayrı bir oturumda (sohbette) çalışır. Formun D-a maddesi tam olarak bunu istiyor. |
| Alt ajan | Opus 5.5, faz oturumunun içinden, hızlı mod **açık** | Dosyaları çakışmayan parçalar paralel yürür. |

Sonnet kullanılmaz: tüm faz oturumları ve alt ajanlar Opus 5.5 ile çalışır. Yalnızca beyin (Fable) hızlı mod kapalı çalışır.

Hızlı mod notu: oturum başlatırken model ve efor seçilebiliyor, hızlı mod ise oturum başladıktan sonra ayrı bir ayarla açılıyor ve uygulama her oturum için onay isteyebilir. Hızlı mod hızlı mod tarifesinden faturalanır; token sayısını değil, birim maliyeti artırır.

### Model ve efor ataması

| İş türü | Model | Efor |
|---|---|---|
| Veri modeli, RLS kuralları, sipariş durum makinesi, AI eşleştirme tasarımı, güvenlik denetimi | Opus | high |
| Teklif akışı, mesajlaşma, AI uçlarının kodlanması | Opus | high |
| Sayfalar, formlar, listeler, yönetici paneli, örnek veri, belgeler, testler | Opus | medium |

### Token kuralları

1. **Tek ortak bağlam dosyası:** `docs/SOZLESME.md` (en fazla ~200 satır): tablo listesi, sayfa haritası, klasör düzeni, adlandırma kuralları. Her oturum kod tabanını taramak yerine bunu okur.
2. **Faz dosyası kendi başına yeter:** amaç, dokunulacak dosyalar, kabul ölçütleri, kapsam dışı. En fazla 80 satır.
3. **Kısa rapor:** her oturum en fazla 10 satır döner: değişen dosyalar, test ve build sonucu, açık sorular.
4. **Beyin kod okumaz:** kontrol `git diff --stat`, test çıktısı ve build sonucuyla yapılır. Ayrıntılı inceleme gerekiyorsa Opus inceleme ajanına verilir.
5. **Faz sonunda harita güncellenir:** `docs/KOD_HARITASI.md`. Sonraki faz yeniden keşif yapmaz.
6. **Paralellik yalnızca dosyalar çakışmıyorsa.**
7. **Test yalnızca kritik mantığa:** durum makinesi, yetki kuralları, puanlama, vergi numarası kontrolü.

---

## 4. Dört ilke (formun C-d maddesi)

Bu kurallar `.cursor/rules/` altında dört dosyaya ve `CLAUDE.md` dosyasına yazılır; her faz dosyasında ilgili maddeler tekrar edilir.

**Güvenlik**
- Her tabloda RLS. Yetki kontrolü sunucuda, asla sadece arayüzde.
- Her girdi Zod ile doğrulanır. Ham HTML basılmaz.
- Vergi levhası ve dekontlar özel depoda, süreli imzalı bağlantıyla açılır. Dosya türü ve boyutu sınırlıdır.
- Gizli anahtarlar yalnızca `.env` içinde, depoya girmez. `.env.example` tutulur.
- Giriş, mesaj ve AI uçlarında hız sınırı.
- AI'a giden kullanıcı metni veri olarak işlenir, komut olarak değil. AI'ın veritabanına yazma yetkisi yoktur, yalnızca öneri üretir.
- Yönetici kararları ve durum değişiklikleri işlem kaydına yazılır.

**Performans ve hız**
- Akış ve listelerde sayfalama. Sık sorgulanan alanlarda dizin.
- Sunucu bileşenleri varsayılan, istemci kodu yalnızca gerektiğinde.
- AI yanıtları akış halinde gösterilir, vektörler bir kez hesaplanıp saklanır.
- Görseller yüklenirken küçültülür.

**Kullanıcı deneyimi**
- Her ekranda boş durum, yükleniyor ve hata hali.
- Sipariş durumu her zaman adım çubuğuyla görünür, sıradaki adım kimde belli olur.
- Formlarda alan bazlı Türkçe hata mesajı. Telefon genişliğinde kullanılabilir.

**Ön yüz tasarım kalitesi**
- Tek renk paleti, tek yazı tipi, shadcn bileşenleri. Özel tasarım yok.
- Tutarlı boşluk ve başlık düzeni. Erişilebilir kontrast ve klavye kullanımı.

---

## 5. Fazlar

Her faz: ayrı oturum, ayrı dosya, ayrı git dalı ve birleştirme isteği. Faz bitince yerelde build ve test geçmeden sonrakine geçilmez (formun D-b maddesi).

| Faz | İçerik | Model / efor | Bittiğinde |
|---|---|---|---|
| **[0](faz-0.md) – Kurulum ve belgeler** | Depo, proje iskeleti, `README.md`, `PROJE_MAKALESI.md`, yol haritası, kural dosyaları, `TEKNOLOJILER.md`, `SOZLESME.md` | Opus / medium | Belgeler GitHub'da, boş uygulama derlenir |
| **[1](faz-1.md) – Teknik altyapı** | shadcn/ui, yerel Supabase, `.env.example`, Vitest, GitHub Actions | Opus / medium | Denetimler yerelde ve GitHub'da geçer |
| **[2](faz-2.md) – Veri modeli ve yetki** | Tüm tablolar ve geçişler, RLS, dosya depoları, örnek veri (50 üretici, 20 toptancı, 30 talep) | Opus / high | Yetki testleri geçer |
| **[3](faz-3.md) – Kimlik, profil ve doğrulama** | Kayıt ve giriş, roller, profil, vergi numarası kontrolü, doğrulama başvurusu | Opus / medium | Dört rolle giriş yapılır |
| **[4](faz-4.md) – Akış ve ilanlar** | Gönderi türleri, görünürlük seçimi, akış, gönderi ayrıntısı | Opus / medium | İlan açılır, doğru kişilere görünür |
| **[5](faz-5.md) – Arama ve toptan stok** | Metin araması, filtreler, stok kataloğu, kademeli fiyat | Opus / medium | İlan aranıp bulunur, adede göre fiyat doğru çıkar |
| **[6](faz-6.md) – Teklif** | Teklif formu, parça bazlı teklif, karşılaştırma tablosu, kabul ve ret | Opus / high | Bir talebe üç teklif gelir, karşılaştırılır, biri kabul edilir |
| **[7](faz-7.md) – Anlaşma ve sipariş** | Durum makinesi, kapora kaydı ve dekont, numune adımları, sipariş ekranı | Opus / high | Bir sipariş baştan sona yürür |
| **[8](faz-8.md) – Mesajlaşma ve bildirim** | Anlık sohbet, telefon/IBAN maskeleme, uygulama içi bildirim | Opus / high | İki hesap anlık yazışır, bildirim alır |
| **[9](faz-9.md) – Puanlama ve itiraz** | Karşılıklı puan, itiraz açma, yönetici kararı | Opus / medium, sonunda high inceleme | İtiraz karara bağlanır, puan profile yansır |
| **[10](faz-10.md) – Yönetici paneli** | Başvurular, ilan ve kullanıcı denetimi, işlem kaydı | Opus / medium, sonunda high inceleme | Her yönetici kararı kayda geçer |
| **[11](faz-11.md) – AI: talep ve parça** | Talep düzenleyici, parça ayırıcı, kota, sahte sağlayıcı | Opus / high | "Elektrikli yükselen masa" talebi parçalara ayrılır |
| **[12](faz-12.md) – AI: arama ve eşleştirme** | Vektör araması, parça başına üretici, üreticiye uygun talep önerisi | Opus / high | Parçalara uygun üretici önerilir |
| **[13](faz-13.md) – Güvenlik ve performans denetimi** | Yetki ve saldırı denemeleri, Lighthouse, yavaş sorgular | Opus / high | Kritik bulgular kapatılır |
| **[14](faz-14.md) – Testler ve uç durumlar** | Uçtan uca testler, uç durumlar, kullanılabilirlik, test raporu | Opus / medium | Dört senaryo geçer, rapor yazılır |
| **[15](faz-15.md) – Yayına hazırlık** | Üretim derlemesi, ortam değişkenleri, yasal sayfalar, hata sayfaları | Opus / medium | Uygulama canlıya alınabilir durumda |
| **[16](faz-16.md) – Canlı yayın ve teslim** | Canlı veritabanı, Vercel, alan adı ve SSL, canlı duman testi, teslim | Opus / medium | Site alan adında SSL ile açık |

---

## 6. Hocanın formuyla eşleşme

| Form maddesi | Karşılığı |
|---|---|
| Kapak sayfası | Faz 0: `README.md` kapaktaki alanlarla birebir aynı doldurulur |
| A – Proje dosyası | Faz 0: klasör düzeni, GitHub bağlantısı, belge yapısı |
| B – Makale | Faz 0: `PROJE_MAKALESI.md` (problem, çözüm mimarisi, hedef kitle, kazanımlar); Faz 14'te güncellenir |
| C-a, C-c – Faz faz yol haritası | `docs/roadmap/faz-0.md` … `faz-16.md`, her biri yapılacaklar listesi biçiminde |
| C-b – Teknoloji ve sürümler | `docs/TEKNOLOJILER.md` |
| C-d – Dört ilke | `.cursor/rules/` altında dört dosya + her faz dosyasında ilgili bölüm |
| C-e – GitHub | Her faz ayrı dal ve birleştirme isteği, düzenli commit geçmişi |
| D-a – Ayrı sohbet | Her faz ayrı oturum; oturum kayıtları `docs/oturumlar/` altına özetlenir |
| D-b – Yerelde hatasız | Her faz sonunda build ve test kapısı |
| D-c – Testler ve uç durumlar | Faz 13–14 + `docs/TEST_RAPORU.md` |
| E – Yayına hazır | Faz 15 |
| F – Canlıda | Faz 16 |

---

## 7. Dış gereksinimler

| Gereksinim | Ne zaman | Durum |
|---|---|---|
| GitHub deposu | Faz 0 | Hazır |
| Kapak bilgileri | Faz 0 | Hazır; teslim tarihi teslim günü yazılır |
| Supabase ve Vercel hesabı (ücretsiz katman yeter) | Faz 16 | Bekliyor; o zamana kadar yerel Supabase kullanılır |
| Venice API anahtarı | Faz 16 | Bekliyor; o zamana kadar sahte sağlayıcı kullanılır |
| Alan adı | Faz 16 | Bekliyor |

## 8. Riskler

- **Kapsam büyük.** Kurulumdan sonra 16 faz var. Süre sıkışırsa ilk kısılacaklar sırasıyla: üreticiye öneri (AI 4), parça bazlı teklif, mesaj maskeleme.
- **Form canlı site istiyor.** E ve F maddeleri canlı sunucu, SSL ve alan adı istiyor; Faz 15 ve 16 bu yüzden planda.
- **Örnek veri.** Sistem boş görünmesin diye Faz 2'de örnek veri yüklenir; demoda bunun örnek olduğu söylenmeli.
- **AI maliyeti.** Uçlarda hız sınırı ve kullanıcı başına günlük kota olacak.
