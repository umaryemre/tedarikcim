# Sunum ve Tanıtım Notları

Projeyi 10–12 dakikada canlı sitede göstermek için akış. Hesaplar canlı örnek veridir (`…@ornek.tedarikcim.test`, parola parola yöneticisinde; bkz. [YAYIN.md](YAYIN.md) 3.3). Yönetici kısmı gerçek yönetici hesabıyla gösterilir. Tarayıcıda dört ayrı profil (ya da biri gizli pencere) açık tutulursa roller arasında giriş çıkış yapılmaz.

## Hazırlık (sunumdan bir gün önce)

- [ ] Site açılıyor; Supabase projesi duraklatılmamış; `scripts/canli-denetim.sql` 11/11 `tamam`.
- [ ] `npm run canli:duman -- https://<alan-adı>` → `0 hata`.
- [ ] Gösterimde kullanılacak talep için bir taslak metin hazır (aşağıda).
- [ ] İnternet koparsa diye ana ekranların görüntüleri ve [TEST_RAPORU.md](TEST_RAPORU.md) yanınızda.

## Akış

| Süre | Ekran | Söylenecek |
|---|---|---|
| 1 dk | Ana sayfa (telefon boyutunda da) | Problem: üretici bulmak ve teklifleri karşılaştırmak dağınık. Tedarikçim talebi tek yerde toplar. Üstteki şerit: bu tanıtım sürümünde veri örnektir, ödeme yapılmaz. |
| 2 dk | Alıcı → "Talep aç" | Talebi kendi sözleriyle yazar; yapay zekâ önerisi (anahtar varsa) başlık, ölçü, malzeme, adet çıkarır, parçalara ayırır. Anahtar yoksa "kapalı" der, form elle doldurulur: sistem yapay zekâya bağımlı değil. |
| 1 dk | "Üretici bul" | "Bunu üreten var mı?" araması; doğrulanmış firmalar ve önerinin nedeni. |
| 2 dk | Üretici → talep → "Teklif ver" | Birim fiyat, en az adet, teslim süresi, numune, kalıp maliyeti; hepsi aynı alanlarla. |
| 2 dk | Alıcı → "Teklifleri karşılaştır" | Toplam maliyete ve süreye göre sıralama; kabul → anlaşma. Kapora: platform para tutmaz, dekont yüklenir. |
| 1 dk | Mesajlar | Anlık sohbet; anlaşma öncesi telefon ve IBAN gizlenir. |
| 1 dk | Yönetici | Doğrulama başvurusu, şikâyet, itiraz kararı; her karar işlem kaydında. |
| 1 dk | Kod ve süreç | GitHub: 17 faz, her biri ayrı dal ve birleştirme isteği; CI'da gizli anahtar taraması, lint, tip, 500+ birim, 320+ yetki, 37 uçtan uca test. RLS her tabloda. |

Gösterim talebi için örnek metin: *"Ofisimiz için 250 adet elektrikli yükselen masa istiyoruz. 140x70 cm, çelik iskelet, MDF tabla, iki ay içinde teslim. Montajı biz yapacağız."*

## Olası sorular

- **Para nasıl güvende?** Platform para tutmaz; kapora doğrudan üreticiye gider, kaydı ve dekontu girilir. Anlaşmazlıkta itiraz ve yönetici kararı var.
- **Yapay zekâ yanlış derse?** Öneri yalnızca forma yazılır, kullanıcı onaylar; modelin veritabanına yazma yetkisi yok. Çıktı şemayla doğrulanır, kişisel veri gönderilmeden gizlenir.
- **Başkasının verisini görebilir miyim?** Her tabloda satır düzeyi güvenlik; `npm run test:yetki` bütün tabloları dört rolle dener.
- **Neden "(Örnek)"?** Canlı sitedeki firmalar gerçek değil; yanlışlıkla gerçek sanılmasın diye adlarında ve her sayfanın üstünde yazar.
