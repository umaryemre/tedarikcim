# Faz 5 – Arama ve Toptan Stok

**Dal:** `faz-5-arama-stok` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 4

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

İlanların aranıp filtrelenmesini ve toptancının kademeli fiyatlı ürün kataloğunu kurmak.

## Yapılacaklar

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
- [ ] Türkçe harf eşleşmesi ve fiyat kademesi için testler
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-5.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/(uygulama)/akis/`, `src/app/(uygulama)/stok/`, `src/components/stok/`, `src/lib/gonderi/`, `src/lib/stok/`, gerekirse `supabase/migrations/`

## Kabul ölçütleri

- [ ] "Yalnızca doğrulanmış" ilan, doğrulanmamış hesabın aramasında çıkmaz
- [ ] Filtreli sayfanın bağlantısı başka tarayıcıda aynı sonucu açar
- [ ] Kademeli fiyat sınır adetlerinde doğru sonucu verir
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Teklif verme (Faz 6), yapay zekâ araması ve öneri (Faz 12), sepet ve doğrudan satın alma.

## Dört ilke

**Güvenlik**
- [ ] Arama sonuçları ve sonuç sayısı RLS'ten geçer; gizli ilanın varlığı anlaşılmaz
- [ ] Stok ve fiyatı yalnızca ürünün sahibi değiştirebilir
- [ ] Arama metni sorguya parametre olarak verilir

**Performans ve hız**
- [ ] Akış sorgusunda tür, kategori ve tarih için birleşik dizin; aramada metin dizini
- [ ] Kart listesi sunucu bileşenidir; yalnızca filtre çubuğu istemci kodudur

**Kullanıcı deneyimi**
- [ ] Boş akış, sonuçsuz arama ve boş katalog için yönlendiren boş durumlar
- [ ] Etkin filtreler görünür ve tek dokunuşla temizlenir

**Ön yüz tasarım kalitesi**
- [ ] Filtre çubuğu telefonda açılır panele dönüşür, dokunma alanları en az 44 px
- [ ] Fiyat kademeleri küçük bir tabloda, sayılar sağa hizalı gösterilir
