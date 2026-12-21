# Faz 12 – AI: Arama ve Eşleştirme

**Dal:** `faz-12-ai-eslestirme` · **Model / efor:** Opus / high · **Önkoşul:** Faz 11

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`, `kullanici-deneyimi.mdc`

## Amaç

Alıcıya ürününü üreten ya da benzerini satan firmaları, üreticiye de kendi işine uyan açık talepleri göstermek.

## Yapılacaklar

### Benzerlik araması
- [x] Vektör modelinin seçimi (Türkçe desteği ölçülerek) ve `docs/TEKNOLOJILER.md` kaydı
- [x] Ürün, yetenek ve taleplerin vektörlerinin pgvector ile saklanması
- [x] "Bunu üreten ya da benzerini satan var mı?" araması: vektör ve metin sonuçlarının birleştirilmesi

### Eşleştirme ve öneri
- [x] Her parça için uygun üretici listesi
- [x] Üreticinin yeteneklerine uygun açık taleplerin listelenmesi
- [x] Önerinin nedeninin tek cümleyle yazılması

### Test ve belge
- [x] En az 10 örnek talepten oluşan değerlendirme kümesi ve sonuç tablosu
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-12.md`
- [x] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/lib/ai/`, `src/components/ai/`, `src/app/(uygulama)/akis/`, `docs/TEKNOLOJILER.md`, `supabase/migrations/` (vektör sütunları)

## Kabul ölçütleri

- [x] "Elektrikli yükselen masa" talebinin her parçasına örnek veriden üretici önerilir
- [ ] Örnek veride karşılığı olan aramada doğru firma ilk beşte çıkar (53 aramanın 47'sinde çıkıyor; `docs/DEGERLENDIRME.md`)
- [x] Sistemde uygun firma yoksa bu açıkça söylenir, firma uydurulmaz
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Otomatik teklif verme ya da kabul, ücretli öne çıkarma, itiraz kararı.

## Dört ilke

**Güvenlik**
- [x] Arama sonuçları RLS'ten geçer; gizli ilan öneride görünmez
- [x] Öneri nedeninde yalnızca herkese açık firma bilgisi kullanılır

**Performans ve hız**
- [x] Vektör bir kez hesaplanır, yalnızca metin değişince yenilenir
- [x] Vektör sütununda dizin vardır; arama süresi ölçülüp oturum kaydına yazılır

**Kullanıcı deneyimi**
- [x] Her önerinin neden çıktığı tek cümleyle görünür
- [x] Vektör servisi çalışmazken arama metin aramasıyla sürer

**Ön yüz tasarım kalitesi**
- [x] Öneriler akıştaki kart bileşeniyle gösterilir, "öneri" etiketi taşır
- [x] Parça başına öneri listesi telefonda açılır kapanır bölümlerdir
