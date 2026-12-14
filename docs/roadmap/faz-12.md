# Faz 12 – AI: Arama ve Eşleştirme

**Dal:** `faz-12-ai-eslestirme` · **Model / efor:** Opus / high · **Önkoşul:** Faz 11

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`, `kullanici-deneyimi.mdc`

## Amaç

Alıcıya ürününü üreten ya da benzerini satan firmaları, üreticiye de kendi işine uyan açık talepleri göstermek.

## Yapılacaklar

### Benzerlik araması
- [ ] Vektör modelinin seçimi (Türkçe desteği ölçülerek) ve `docs/TEKNOLOJILER.md` kaydı
- [ ] Ürün, yetenek ve taleplerin vektörlerinin pgvector ile saklanması
- [ ] "Bunu üreten ya da benzerini satan var mı?" araması: vektör ve metin sonuçlarının birleştirilmesi

### Eşleştirme ve öneri
- [ ] Her parça için uygun üretici listesi
- [ ] Üreticinin yeteneklerine uygun açık taleplerin listelenmesi
- [ ] Önerinin nedeninin tek cümleyle yazılması

### Test ve belge
- [ ] En az 10 örnek talepten oluşan değerlendirme kümesi ve sonuç tablosu
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-12.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/lib/ai/`, `src/components/ai/`, `src/app/(uygulama)/akis/`, `docs/TEKNOLOJILER.md`, `supabase/migrations/` (vektör sütunları)

## Kabul ölçütleri

- [ ] "Elektrikli yükselen masa" talebinin her parçasına örnek veriden üretici önerilir
- [ ] Örnek veride karşılığı olan aramada doğru firma ilk beşte çıkar
- [ ] Sistemde uygun firma yoksa bu açıkça söylenir, firma uydurulmaz
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Otomatik teklif verme ya da kabul, ücretli öne çıkarma, itiraz kararı.

## Dört ilke

**Güvenlik**
- [ ] Arama sonuçları RLS'ten geçer; gizli ilan öneride görünmez
- [ ] Öneri nedeninde yalnızca herkese açık firma bilgisi kullanılır

**Performans ve hız**
- [ ] Vektör bir kez hesaplanır, yalnızca metin değişince yenilenir
- [ ] Vektör sütununda dizin vardır; arama süresi ölçülüp oturum kaydına yazılır

**Kullanıcı deneyimi**
- [ ] Her önerinin neden çıktığı tek cümleyle görünür
- [ ] Vektör servisi çalışmazken arama metin aramasıyla sürer

**Ön yüz tasarım kalitesi**
- [ ] Öneriler akıştaki kart bileşeniyle gösterilir, "öneri" etiketi taşır
- [ ] Parça başına öneri listesi telefonda açılır kapanır bölümlerdir
