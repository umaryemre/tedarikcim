# Faz 2 – Akış ve İlanlar

**Dal:** `faz-2-akis` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 1

## Amaç

Kullanıcıların talep ve stok ilanı açtığı, akışta görüp aradığı bölümü kurmak. Faz sonunda her ilan yalnızca görmesi gereken kişilere görünür.

## Yapılacaklar

### Gönderi oluşturma
- [ ] Üç tür için form: üretim talebi, toptan alım talebi, toptan stok ilanı
- [ ] Ortak alanlar: başlık, açıklama, kategori, adet, hedef teslim tarihi, görseller
- [ ] Görünürlük seçimi: herkes ya da yalnızca doğrulanmış üretici/toptancı
- [ ] Üretim talebinde isteğe bağlı parça listesi (Faz 3'teki parça bazlı teklif için)
- [ ] Gönderiyi düzenleme, kapatma ve yeniden açma (yalnızca sahibi)

### Akış
- [ ] Gönderi kartı: tür, başlık, kategori, adet, firma, doğrulanmış rozeti, tarih
- [ ] Yeniden eskiye sıralı akış, imleç (cursor) tabanlı sayfalama
- [ ] Gönderi ayrıntı sayfası; kapalı gönderinin açıkça belirtilmesi
- [ ] Oturumsuz ziyaretçiye yalnızca "herkes" görünürlüğündeki gönderiler

### Arama ve filtre
- [ ] Tür, kategori ve doğrulanmış firma filtresi
- [ ] Türkçe metin araması (başlık ve açıklama; i/İ ve ı/I doğru eşleşir)
- [ ] Filtrelerin adres çubuğunda tutulması (bağlantı paylaşılabilir, geri tuşu çalışır)

### Toptan stok kataloğu
- [ ] Ürün ekleme ve düzenleme: stok adedi, en az sipariş adedi, birim
- [ ] Kademeli fiyat: adet aralıkları çakışamaz, adet arttıkça fiyat artamaz
- [ ] Girilen adede göre geçerli fiyatı hesaplayan saf işlev (birim testli)
- [ ] Toptancının katalog sayfası ve ürün ayrıntı sayfası

### Test ve belge
- [ ] Görünürlük testleri: oturumsuz, doğrulanmamış, doğrulanmış, gönderi sahibi
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-2.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/(uygulama)/akis/`, `src/app/(uygulama)/gonderi/`, `src/app/(uygulama)/stok/`, `src/components/gonderi/`, `src/components/stok/`, `src/lib/gonderi/`, `src/lib/stok/`, gerekirse `supabase/migrations/`

## Kabul ölçütleri

- [ ] Üç türde de ilan açılır ve akışta görünür
- [ ] "Yalnızca doğrulanmış" ilan, doğrulanmamış hesapta ne akışta, ne aramada, ne de doğrudan bağlantıyla açılır
- [ ] Başkasının ilanı düzenlenemez (istek elle gönderilse bile)
- [ ] 1000 gönderiyle akış sayfalanır, aynı gönderi iki kez görünmez
- [ ] Kademeli fiyat sınır adetlerinde doğru sonucu verir
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Teklif verme (Faz 3), beğeni/yorum/takip, yapay zekâ araması ve öneri (Faz 6), sepet ve doğrudan satın alma.

## Dört ilke

**Güvenlik**
- [ ] Görünürlük kuralı RLS'te uygulanır; arayüzde gizlemek yeterli sayılmaz
- [ ] Açıklama düz metin olarak basılır, HTML yorumlanmaz
- [ ] Görsellerde tür ve boyut sınırı; dosya adı sunucuda üretilir
- [ ] Gönderi açmada kullanıcı başına hız sınırı

**Performans ve hız**
- [ ] Akış sorgusunda tür, kategori ve tarih için birleşik dizin; aramada metin dizini
- [ ] Görseller yüklemeden önce küçültülür, `next/image` ile uygun boyutta sunulur
- [ ] Kart listesi sunucu bileşenidir; yalnızca filtre çubuğu istemci kodudur

**Kullanıcı deneyimi**
- [ ] Boş akış, sonuçsuz arama ve boş katalog için yönlendiren boş durumlar
- [ ] Akış yüklenirken kart iskeleti; hata halinde "yeniden dene"
- [ ] Form hatasında yazılan bilgiler kaybolmaz

**Ön yüz tasarım kalitesi**
- [ ] Üç gönderi türü aynı kart düzenini kullanır, yalnızca etiketiyle ayrışır
- [ ] Filtre çubuğu telefonda açılır panele dönüşür, dokunma alanları en az 44 px
