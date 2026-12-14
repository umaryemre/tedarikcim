# Faz 6 – Teklif

**Dal:** `faz-6-teklif` · **Model / efor:** Opus / high · **Önkoşul:** Faz 5

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Sabit değerler, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Üretici ve toptancıların taleplere teklif vermesini, alıcının teklifleri aynı ölçütlerle karşılaştırıp birini kabul etmesini sağlamak.

## Yapılacaklar

### Teklif verme
- [ ] Teklif formu: birim fiyat, en az adet, teslim süresi (gün), numune var/yok ve ücreti, kalıp maliyeti, not
- [ ] Parça bazlı teklif: talebin tamamı ya da seçilen parçası için
- [ ] Teklifi düzenleme ve geri çekme (yalnızca karar verilmeden önce)
- [ ] Teklif geçerlilik tarihi; süresi dolan teklif kabul edilemez
- [ ] Kimin teklif verebileceği: üretim talebine üretici, toptan alım talebine toptancı; kimse kendi talebine teklif veremez
- [ ] "Verdiğim teklifler" listesi ve durumları

### Karşılaştırma
- [ ] Karşılaştırma tablosu: aynı sütunlar, eksik bilgi "belirtilmedi" olarak görünür
- [ ] İstenen adede göre toplam maliyet: birim fiyat × adet + kalıp + numune (saf işlev, birim testli)
- [ ] Toplam maliyet, teslim süresi ve birim fiyata göre sıralama
- [ ] En az adedi talepten yüksek olan tekliflerde uyarı
- [ ] Parça tekliflerinin parçaya göre gruplanması

### Kabul ve ret
- [ ] Kabul: tek işlemde (transaction) teklif kabul edilir ve anlaşma kaydı oluşur
- [ ] Tamamı için teklif kabul edilince diğerleri reddedilir; parça teklifinde yalnızca aynı parçanın teklifleri kapanır
- [ ] Ret ve isteğe bağlı ret nedeni
- [ ] Kabul öncesi özetli onay penceresi

### Test ve belge
- [ ] Birim testleri: toplam maliyet, teklif verme yetkisi, kabul kuralları
- [ ] Aynı anda iki kabul denemesinde yalnızca birinin başarılı olduğunu gösteren test
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-6.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/(uygulama)/gonderi/[id]/teklifler/`, `src/app/(uygulama)/tekliflerim/`, `src/components/teklif/`, `src/lib/teklif/`, `supabase/migrations/` (kabul işlevi)

## Kabul ölçütleri

- [ ] Bir talebe üç firmadan teklif gelir, tabloda karşılaştırılır, biri kabul edilir
- [ ] Kabul sonunda tam olarak bir anlaşma kaydı oluşur
- [ ] Teklif veren firma, rakiplerinin tekliflerini hiçbir yoldan göremez
- [ ] Geri çekilmiş, reddedilmiş ya da süresi dolmuş teklif kabul edilemez
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Anlaşma sonrası adımlar (Faz 7), mesajlaşma (Faz 8), karşı teklif/pazarlık turu, açık artırma, yapay zekâ ile teklif değerlendirme.

## Dört ilke

**Güvenlik**
- [ ] Teklifi yalnızca teklif sahibi ve talep sahibi okur (RLS testi yazılır)
- [ ] Kabul işlemi veritabanında kilitle yapılır; durum istemciden gelen değere göre belirlenmez
- [ ] Fiyat ve adetler Zod ile sınırlanır: negatif, sıfır ve aşırı büyük değerler reddedilir
- [ ] Kabul ve ret işlem kaydına yazılır

**Performans ve hız**
- [ ] Talep kimliği ve teklif durumu üzerinde dizin
- [ ] Tablo tek sorguyla gelir; firma bilgisi için teklif başına ayrı sorgu atılmaz

**Kullanıcı deneyimi**
- [ ] Teklif formunda toplam maliyet yazarken hesaplanıp gösterilir
- [ ] Hiç teklif yokken ne bekleneceğini anlatan boş durum
- [ ] Kabulün sonucu (diğer tekliflerin kapanacağı) onaydan önce açıkça yazılır

**Ön yüz tasarım kalitesi**
- [ ] Sayılar sağa hizalı, para `1.250,00 ₺` biçiminde
- [ ] Geniş ekranda tablo, telefonda aynı sırayla alt alta kartlar
