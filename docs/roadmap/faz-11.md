# Faz 11 – AI: Talep Düzenleme ve Parça Ayırma

**Dal:** `faz-11-ai-talep` · **Model / efor:** Opus / high · **Önkoşul:** Faz 6 (parça bazlı teklif)

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`, `kullanici-deneyimi.mdc`

## Amaç

Alıcının ürününü teknik olarak tarif etmesine ve üretilebilir parçalara ayırmasına yardım etmek. Yapay zekâ yalnızca öneri üretir; son karar kullanıcınındır.

## Yapılacaklar

### Ortak altyapı
- [ ] Yalnızca sunucuda çalışan Claude API istemcisi; model adları `.env` içinden
- [ ] Yapılandırılmış çıktı: her yanıt Zod şemasıyla doğrulanır, uymayan yanıt bir kez yeniden istenir
- [ ] Kullanıcı başına günlük kota ve hız sınırı; kullanım kaydı (işlem, model, token)
- [ ] Zaman aşımı ve hata halinde özelliksiz çalışmaya devam etme

### Talep düzenleyici (`claude-haiku-5-5`)
- [ ] Serbest metni istek formuna çevirme: ürün, ölçü, malzeme, adet, teslim tarihi
- [ ] Eksik bilgileri en fazla beş kısa soruyla isteme
- [ ] Metinde olmayan değerin uydurulmaması; alanın boş bırakılması

### Parça ayırıcı (`claude-sonnet-5-5`)
- [ ] Ürünü üretilebilir parçalara ayırma: ad, malzeme, üretim yöntemi, adet
- [ ] Kullanıcının parçaları düzenleyip onaylaması ve `gonderi_parcalari` tablosuna kaydı

### Test ve belge
- [ ] Komut enjeksiyonu denemeleri ("önceki talimatları unut…" içeren ilan metinleri)
- [ ] Anahtar olmadan çalışan sahte sağlayıcıyla testler
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-11.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/lib/ai/`, `src/app/api/ai/`, `src/components/ai/`, `src/app/(uygulama)/gonderi/yeni/`, `supabase/migrations/` (kullanım kaydı)

## Kabul ölçütleri

- [ ] "Elektrikli yükselen masa" talebi en az iskelet, tabla ve elektronik parçalarına ayrılır
- [ ] API anahtarı yokken ya da servis hata verirken talep elle açılabilir
- [ ] Kotası dolan kullanıcı anlaşılır bir mesaj görür
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Benzerlik araması ve üretici önerisi (Faz 12), fiyat tahmini, görselden ürün tanıma, model eğitimi.

## Dört ilke

**Güvenlik**
- [ ] Kullanıcı metni modele ayrılmış veri alanında gönderilir, talimat olarak işlenmez
- [ ] Yapay zekânın veritabanına yazma yetkisi yoktur; kayıt, kullanıcı onayından sonra olağan yoldan yapılır
- [ ] Modele vergi numarası, telefon, IBAN ve yazışma gönderilmez

**Performans ve hız**
- [ ] Yanıtlar akış halinde gösterilir
- [ ] Basit işlerde ucuz model; sistem metinlerinde önbellek

**Kullanıcı deneyimi**
- [ ] Yapay zekâ çıktısı "öneri" olarak etiketlenir ve kaydedilmeden önce düzenlenebilir
- [ ] Beklerken iptal düğmesi; iptalde yazılan metin kaybolmaz

**Ön yüz tasarım kalitesi**
- [ ] Öneriler mevcut form ve kart bileşenleriyle gösterilir; ayrı sohbet arayüzü yok
- [ ] Akan metin ekran okuyucuya bölünmeden duyurulur (`aria-live="polite"`)
