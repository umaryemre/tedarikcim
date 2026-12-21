# Faz 4 – Akış ve İlanlar

**Dal:** `faz-4-akis` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 3

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Sabit değerler, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Kullanıcıların talep ve stok ilanı açtığı, akışta gördüğü bölümü kurmak. Faz sonunda her ilan yalnızca görmesi gereken kişilere görünür.

## Yapılacaklar

### Gönderi oluşturma
- [x] Üç tür için form: üretim talebi, toptan alım talebi, toptan stok ilanı
- [x] Ortak alanlar: başlık, açıklama, kategori, adet, hedef teslim tarihi, görseller
- [x] Görünürlük seçimi: herkes ya da yalnızca doğrulanmış üretici/toptancı
- [x] Üretim talebinde isteğe bağlı parça listesi (Faz 6'daki parça bazlı teklif için)
- [x] Gönderiyi düzenleme, kapatma ve yeniden açma (yalnızca sahibi)

### Akış
- [x] Gönderi kartı: tür, başlık, kategori, adet, firma, doğrulanmış rozeti, tarih
- [x] Yeniden eskiye sıralı akış, imleç (cursor) tabanlı sayfalama
- [x] Gönderi ayrıntı sayfası; kapalı gönderinin açıkça belirtilmesi
- [x] Oturumsuz ziyaretçiye yalnızca "herkes" görünürlüğündeki gönderiler

### Test ve belge
- [x] Görünürlük testleri: oturumsuz, doğrulanmamış, doğrulanmış, gönderi sahibi
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-4.md`
- [x] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/(uygulama)/akis/`, `src/app/(uygulama)/gonderi/`, `src/components/gonderi/`, `src/lib/gonderi/`, gerekirse `supabase/migrations/`

## Kabul ölçütleri

- [x] Üç türde de ilan açılır ve akışta görünür
- [x] "Yalnızca doğrulanmış" ilan, doğrulanmamış hesapta ne akışta ne de doğrudan bağlantıyla açılır
- [x] Başkasının ilanı düzenlenemez (istek elle gönderilse bile)
- [x] 1000 gönderiyle akış sayfalanır, aynı gönderi iki kez görünmez
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Arama, filtre ve stok kataloğu (Faz 5), teklif verme (Faz 6), beğeni/yorum/takip.

## Dört ilke

**Güvenlik**
- [x] Görünürlük kuralı RLS'te uygulanır; arayüzde gizlemek yeterli sayılmaz
- [x] Açıklama düz metin olarak basılır, HTML yorumlanmaz
- [x] Görsellerde tür ve boyut sınırı; dosya adı sunucuda üretilir
- [x] Gönderi açmada kullanıcı başına hız sınırı

**Performans ve hız**
- [x] Görseller yüklemeden önce küçültülür, `next/image` ile uygun boyutta sunulur
- [x] Akış, tarih ve kimlik dizini üzerinden sayfalanır

**Kullanıcı deneyimi**
- [x] Akış yüklenirken kart iskeleti; hata halinde "yeniden dene"
- [x] Form hatasında yazılan bilgiler kaybolmaz

**Ön yüz tasarım kalitesi**
- [x] Üç gönderi türü aynı kart düzenini kullanır, yalnızca etiketiyle ayrışır
- [x] Görseli olmayan kart da aynı düzende ve bozulmadan görünür
