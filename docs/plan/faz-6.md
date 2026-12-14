# Faz 6 – AI

**Dal:** `faz-6-ai` · **Model / efor:** Opus / high · **Önkoşul:** Faz 2 (ilanlar) ve Faz 3 (parça bazlı teklif)

## Amaç

Alıcının ürününü teknik olarak tarif etmesine ve doğru üreticiyi bulmasına yardım eden dört özelliği eklemek. Yapay zekâ yalnızca öneri üretir; son karar her zaman kullanıcınındır.

## Yapılacaklar

### Ortak altyapı
- [ ] Yalnızca sunucuda çalışan Claude API istemcisi; model adları `.env` içinden
- [ ] Yapılandırılmış çıktı: her yanıt Zod şemasıyla doğrulanır, uymayan yanıt bir kez yeniden istenir
- [ ] Kullanıcı başına günlük kota ve hız sınırı; kullanım kaydı (işlem, model, token)
- [ ] Zaman aşımı ve hata halinde özelliksiz çalışmaya devam etme

### 1. Talep düzenleyici (`claude-haiku-5-5`)
- [ ] Serbest metni istek formuna çevirme: ürün, ölçü, malzeme, adet, teslim tarihi
- [ ] Eksik bilgileri en fazla beş kısa soruyla isteme
- [ ] Metinde olmayan değerin uydurulmaması; alanın boş bırakılması

### 2. Parça ayırıcı (`claude-sonnet-5-5`)
- [ ] Ürünü üretilebilir parçalara ayırma: ad, malzeme, üretim yöntemi, adet
- [ ] Kullanıcının parçaları düzenleyip onaylaması ve `gonderi_parcalari` tablosuna kaydı
- [ ] Her parça için uygun üretici listesi

### 3. Benzerlik araması
- [ ] Vektör modelinin seçimi (Türkçe desteği ölçülerek) ve `docs/TEKNOLOJILER.md` kaydı
- [ ] Ürün, yetenek ve taleplerin vektörlerinin pgvector ile saklanması
- [ ] "Bunu üreten ya da benzerini satan var mı?" araması: vektör ve metin sonuçlarının birleştirilmesi

### 4. Üreticiye öneri
- [ ] Üreticinin yeteneklerine uygun açık taleplerin listelenmesi
- [ ] Önerinin nedeninin tek cümleyle yazılması

### Test ve belge
- [ ] En az 10 örnek talepten oluşan değerlendirme kümesi ve sonuç tablosu
- [ ] Komut enjeksiyonu denemeleri ("önceki talimatları unut…" içeren ilan metinleri)
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-6.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/lib/ai/`, `src/app/api/ai/`, `src/components/ai/`, `src/app/(uygulama)/gonderi/yeni/`, `src/app/(uygulama)/akis/`, `supabase/migrations/` (vektör sütunları, kullanım kaydı)

## Kabul ölçütleri

- [ ] "Elektrikli yükselen masa" talebi en az iskelet, tabla ve elektronik parçalarına ayrılır; her parçaya üretici önerilir
- [ ] Örnek veride karşılığı olan aramada doğru firma ilk beşte çıkar
- [ ] Sistemde uygun firma yoksa bu açıkça söylenir, firma uydurulmaz
- [ ] API anahtarı yokken ya da servis hata verirken talep elle açılabilir
- [ ] Kotası dolan kullanıcı anlaşılır bir mesaj görür
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Otomatik teklif verme ya da kabul, fiyat tahmini, görselden ürün tanıma, model eğitimi, itiraz kararı.

## Dört ilke

**Güvenlik**
- [ ] Kullanıcı metni modele ayrılmış veri alanında gönderilir, talimat olarak işlenmez
- [ ] Yapay zekânın veritabanına yazma yetkisi yoktur; kayıt, kullanıcı onayından sonra olağan yoldan yapılır
- [ ] Arama sonuçları RLS'ten geçer; gizli ilan öneride görünmez
- [ ] Modele vergi numarası, telefon, IBAN ve yazışma gönderilmez

**Performans ve hız**
- [ ] Yanıtlar akış halinde gösterilir
- [ ] Vektör bir kez hesaplanır, yalnızca metin değişince yenilenir
- [ ] Basit işlerde ucuz model; sistem metinlerinde önbellek

**Kullanıcı deneyimi**
- [ ] Yapay zekâ çıktısı "öneri" olarak etiketlenir ve kaydedilmeden önce düzenlenebilir
- [ ] Beklerken iptal düğmesi; iptalde yazılan metin kaybolmaz

**Ön yüz tasarım kalitesi**
- [ ] Öneriler mevcut form ve kart bileşenleriyle gösterilir; ayrı sohbet arayüzü yok
- [ ] Akan metin ekran okuyucuya bölünmeden duyurulur (`aria-live="polite"`)
