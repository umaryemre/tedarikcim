# Faz 6 – Teklif

**Dal:** `faz-6-teklif` · **Model / efor:** Opus / high · **Önkoşul:** Faz 5

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Sabit değerler, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Üretici ve toptancıların taleplere teklif vermesini, alıcının teklifleri aynı ölçütlerle karşılaştırıp birini kabul etmesini sağlamak.

## Yapılacaklar

### Teklif verme
- [x] Teklif formu: birim fiyat, en az adet, teslim süresi (gün), numune var/yok ve ücreti, kalıp maliyeti, not
- [x] Parça bazlı teklif: talebin tamamı ya da seçilen parçası için
- [x] Teklifi düzenleme ve geri çekme (yalnızca karar verilmeden önce)
- [x] Teklif geçerlilik tarihi; süresi dolan teklif kabul edilemez
- [x] Kimin teklif verebileceği: üretim talebine üretici, toptan alım talebine toptancı; kimse kendi talebine teklif veremez
- [x] "Verdiğim teklifler" listesi ve durumları

### Karşılaştırma
- [x] Karşılaştırma tablosu: aynı sütunlar, eksik bilgi "belirtilmedi" olarak görünür
- [x] İstenen adede göre toplam maliyet: birim fiyat × adet + kalıp + numune (saf işlev, birim testli)
- [x] Toplam maliyet, teslim süresi ve birim fiyata göre sıralama
- [x] En az adedi talepten yüksek olan tekliflerde uyarı
- [x] Parça tekliflerinin parçaya göre gruplanması

### Kabul ve ret
- [x] Kabul: tek işlemde (transaction) teklif kabul edilir ve anlaşma kaydı oluşur
- [x] Tamamı için teklif kabul edilince diğerleri reddedilir; parça teklifinde yalnızca aynı parçanın teklifleri kapanır
- [x] Ret ve isteğe bağlı ret nedeni
- [x] Kabul öncesi özetli onay penceresi

### Test ve belge
- [x] Birim testleri: toplam maliyet, teklif verme yetkisi, kabul kuralları
- [x] Aynı anda iki kabul denemesinde yalnızca birinin başarılı olduğunu gösteren test
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-6.md`
- [x] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/(uygulama)/gonderi/[id]/teklifler/`, `src/app/(uygulama)/tekliflerim/`, `src/components/teklif/`, `src/lib/teklif/`, `supabase/migrations/` (kabul işlevi)

## Kabul ölçütleri

- [x] Bir talebe üç firmadan teklif gelir, tabloda karşılaştırılır, biri kabul edilir
- [x] Kabul sonunda tam olarak bir anlaşma kaydı oluşur
- [x] Teklif veren firma, rakiplerinin tekliflerini hiçbir yoldan göremez
- [x] Geri çekilmiş, reddedilmiş ya da süresi dolmuş teklif kabul edilemez
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Anlaşma sonrası adımlar (Faz 7), mesajlaşma (Faz 8), karşı teklif/pazarlık turu, açık artırma, yapay zekâ ile teklif değerlendirme.

## Dört ilke

**Güvenlik**
- [x] Teklifi yalnızca teklif sahibi ve talep sahibi okur (RLS testi yazılır)
- [x] Kabul işlemi veritabanında kilitle yapılır; durum istemciden gelen değere göre belirlenmez
- [x] Fiyat ve adetler Zod ile sınırlanır: negatif, sıfır ve aşırı büyük değerler reddedilir
- [x] Kabul ve ret işlem kaydına yazılır

**Performans ve hız**
- [x] Talep kimliği ve teklif durumu üzerinde dizin
- [x] Tablo tek sorguyla gelir; firma bilgisi için teklif başına ayrı sorgu atılmaz

**Kullanıcı deneyimi**
- [x] Teklif formunda toplam maliyet yazarken hesaplanıp gösterilir
- [x] Hiç teklif yokken ne bekleneceğini anlatan boş durum
- [x] Kabulün sonucu (diğer tekliflerin kapanacağı) onaydan önce açıkça yazılır

**Ön yüz tasarım kalitesi**
- [x] Sayılar sağa hizalı, para `1.250,00 ₺` biçiminde
- [x] Geniş ekranda tablo, telefonda aynı sırayla alt alta kartlar
