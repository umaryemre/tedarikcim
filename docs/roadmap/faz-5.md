# Faz 5 – Arama ve Toptan Stok

**Dal:** `faz-5-arama-stok` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 4

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

İlanların aranıp filtrelenmesini ve toptancının kademeli fiyatlı ürün kataloğunu kurmak.

## Yapılacaklar

### Arama ve filtre
- [x] Tür, kategori ve doğrulanmış firma filtresi
- [x] Türkçe metin araması (başlık ve açıklama; i/İ ve ı/I doğru eşleşir)
- [x] Filtrelerin adres çubuğunda tutulması (bağlantı paylaşılabilir, geri tuşu çalışır)

### Toptan stok kataloğu
- [x] Ürün ekleme ve düzenleme: stok adedi, en az sipariş adedi, birim
- [x] Kademeli fiyat: adet aralıkları çakışamaz, adet arttıkça fiyat artamaz
- [x] Girilen adede göre geçerli fiyatı hesaplayan saf işlev (birim testli)
- [x] Toptancının katalog sayfası ve ürün ayrıntı sayfası

### Test ve belge
- [x] Türkçe harf eşleşmesi ve fiyat kademesi için testler
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-5.md`
- [x] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/(uygulama)/akis/`, `src/app/(uygulama)/stok/`, `src/components/stok/`, `src/lib/gonderi/`, `src/lib/stok/`, gerekirse `supabase/migrations/`

## Kabul ölçütleri

- [x] "Yalnızca doğrulanmış" ilan, doğrulanmamış hesabın aramasında çıkmaz
- [x] Filtreli sayfanın bağlantısı başka tarayıcıda aynı sonucu açar
- [x] Kademeli fiyat sınır adetlerinde doğru sonucu verir
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Teklif verme (Faz 6), yapay zekâ araması ve öneri (Faz 12), sepet ve doğrudan satın alma.

## Dört ilke

**Güvenlik**
- [x] Arama sonuçları ve sonuç sayısı RLS'ten geçer; gizli ilanın varlığı anlaşılmaz
- [x] Stok ve fiyatı yalnızca ürünün sahibi değiştirebilir
- [x] Arama metni sorguya parametre olarak verilir

**Performans ve hız**
- [x] Akış sorgusunda tür, kategori ve tarih için birleşik dizin; aramada metin dizini
- [x] Kart listesi sunucu bileşenidir; yalnızca filtre çubuğu istemci kodudur

**Kullanıcı deneyimi**
- [x] Boş akış, sonuçsuz arama ve boş katalog için yönlendiren boş durumlar
- [x] Etkin filtreler görünür ve tek dokunuşla temizlenir

**Ön yüz tasarım kalitesi**
- [x] Filtre çubuğu telefonda açılır panele dönüşür, dokunma alanları en az 44 px
- [x] Fiyat kademeleri küçük bir tabloda, sayılar sağa hizalı gösterilir
