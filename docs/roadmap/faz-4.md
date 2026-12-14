# Faz 4 – Akış ve İlanlar

**Dal:** `faz-4-akis` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 3

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Sabit değerler, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Kullanıcıların talep ve stok ilanı açtığı, akışta gördüğü bölümü kurmak. Faz sonunda her ilan yalnızca görmesi gereken kişilere görünür.

## Yapılacaklar

### Gönderi oluşturma
- [ ] Üç tür için form: üretim talebi, toptan alım talebi, toptan stok ilanı
- [ ] Ortak alanlar: başlık, açıklama, kategori, adet, hedef teslim tarihi, görseller
- [ ] Görünürlük seçimi: herkes ya da yalnızca doğrulanmış üretici/toptancı
- [ ] Üretim talebinde isteğe bağlı parça listesi (Faz 6'daki parça bazlı teklif için)
- [ ] Gönderiyi düzenleme, kapatma ve yeniden açma (yalnızca sahibi)

### Akış
- [ ] Gönderi kartı: tür, başlık, kategori, adet, firma, doğrulanmış rozeti, tarih
- [ ] Yeniden eskiye sıralı akış, imleç (cursor) tabanlı sayfalama
- [ ] Gönderi ayrıntı sayfası; kapalı gönderinin açıkça belirtilmesi
- [ ] Oturumsuz ziyaretçiye yalnızca "herkes" görünürlüğündeki gönderiler

### Test ve belge
- [ ] Görünürlük testleri: oturumsuz, doğrulanmamış, doğrulanmış, gönderi sahibi
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-4.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/(uygulama)/akis/`, `src/app/(uygulama)/gonderi/`, `src/components/gonderi/`, `src/lib/gonderi/`, gerekirse `supabase/migrations/`

## Kabul ölçütleri

- [ ] Üç türde de ilan açılır ve akışta görünür
- [ ] "Yalnızca doğrulanmış" ilan, doğrulanmamış hesapta ne akışta ne de doğrudan bağlantıyla açılır
- [ ] Başkasının ilanı düzenlenemez (istek elle gönderilse bile)
- [ ] 1000 gönderiyle akış sayfalanır, aynı gönderi iki kez görünmez
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Arama, filtre ve stok kataloğu (Faz 5), teklif verme (Faz 6), beğeni/yorum/takip.

## Dört ilke

**Güvenlik**
- [ ] Görünürlük kuralı RLS'te uygulanır; arayüzde gizlemek yeterli sayılmaz
- [ ] Açıklama düz metin olarak basılır, HTML yorumlanmaz
- [ ] Görsellerde tür ve boyut sınırı; dosya adı sunucuda üretilir
- [ ] Gönderi açmada kullanıcı başına hız sınırı

**Performans ve hız**
- [ ] Görseller yüklemeden önce küçültülür, `next/image` ile uygun boyutta sunulur
- [ ] Akış, tarih ve kimlik dizini üzerinden sayfalanır

**Kullanıcı deneyimi**
- [ ] Akış yüklenirken kart iskeleti; hata halinde "yeniden dene"
- [ ] Form hatasında yazılan bilgiler kaybolmaz

**Ön yüz tasarım kalitesi**
- [ ] Üç gönderi türü aynı kart düzenini kullanır, yalnızca etiketiyle ayrışır
- [ ] Görseli olmayan kart da aynı düzende ve bozulmadan görünür
