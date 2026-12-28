# Tedarikçim Kullanma Kılavuzu

Tedarikçim, ürün arayan alıcıyı üretici ve toptancıyla buluşturur. Alıcı ne istediğini yazar, firmalar teklif verir, sipariş teslime kadar tek yerden izlenir.

**Site:** https://tedarikcim.vercel.app

> Bu bir tanıtım sürümüdür. Adında "(Örnek)" yazan firmalar gerçek değildir; gerçek alışveriş ve ödeme yapılmaz.

**Hangi bölüm size göre?**
[Başlangıç](#1-başlangıç) · [Alıcıyım](#2-alıcıyım) · [Üretici ya da toptancıyım](#3-üretici-ya-da-toptancıyım) · [Siparişi izleme](#4-siparişi-izleme) · [Yöneticiyim](#5-yöneticiyim) · [Sık sorulanlar](#6-sık-sorulanlar)

---

## 1. Başlangıç

1. Sağ üstten **Kayıt ol**'a basın.
2. Hesap türünüzü seçin. Birden fazla seçebilir, sonra değiştirebilirsiniz.
3. Bilgilerinizi yazıp kaydolun, e-postanıza gelen bağlantıyla hesabınızı onaylayın.
4. **Profil** sayfasında firmanızı ekleyin.

| Hesap türü | Ne yapar? |
|---|---|
| **Alıcı** | Talep açar, teklifleri karşılaştırır, sipariş verir |
| **Üretici** | Üretim taleplerine teklif verir |
| **Toptancı** | Stoktaki ürünlerini listeler, toptan alım taleplerine teklif verir |

![Kayıt sayfası](docs/gorseller/kayit.jpg)

## 2. Alıcıyım

Ürün bulmanın iki yolu vardır: firmayı kendiniz ararsınız ya da talep açıp teklif beklersiniz.

### Firma arayın

1. Menüden **Üretici bul**'a girin.
2. Aradığınızı kendi sözlerinizle yazın. Örnek: *kafemiz için ahşap masa*
3. Beğendiğiniz firmaya tıklayın.

![Üretici bul sayfası](docs/gorseller/uretici-bul.jpg)

Firma sayfasında iki düğme vardır:

- **Teklif iste:** Açık bir talebinizi seçersiniz ya da yeni talep açarsınız. Firmaya bildirim gider.
- **Mesaj gönder:** Teklif beklemeden soru sorarsınız. Firma yanıtlayana kadar en fazla 5 mesaj yazabilirsiniz.

![Firma sayfası](docs/gorseller/firma.jpg)

### Talep açın

1. **Akış** sayfasında **İlan aç**'a basın.
2. Türü seçin: ürettirecekseniz **Üretim talebi**, hazır ürün alacaksanız **Toptan alım**.
3. Başlık, açıklama, kategori, adet ve şehri yazın. İsterseniz fotoğraf ekleyin.
4. **İlanı yayınla**'ya basın.

İpucu: Açıklamayı yazıp **Öneri al**'a basarsanız yapay zekâ ölçü, malzeme ve adet gibi bilgileri sizin için ayırır. Yayınlamadan önce kontrol edin.

![Talep açma formu](docs/gorseller/talep.jpg)

### Teklifleri karşılaştırın

1. Teklif gelince bildirim alırsınız.
2. Talebinizi açıp **Teklifleri karşılaştır**'a basın.
3. Toplam maliyete, teslim süresine ya da birim fiyata göre sıralayın.
4. Uygun olanda **Kabul et**'e basın. Anlaşma oluşur.

![Teklif karşılaştırma tablosu](docs/gorseller/teklifler.jpg)

## 3. Üretici ya da toptancıyım

### Firmanızı doğrulatın

1. **Profil**'de firmanızı ekleyin. Ne ürettiğinizi ya da sattığınızı açıkça yazın; aramada bu yazıyla bulunursunuz.
2. **Doğrulama** sayfasında vergi numaranızı yazıp vergi levhanızı yükleyin.
3. Yönetici onaylayınca firmanızda **Doğrulanmış** rozeti görünür.

### Teklif verin

1. **Akış**'ta bir talebi açın ya da "Sizden teklif isteniyor" bildirimine tıklayın.
2. **Teklif ver**'e basın.
3. Birim fiyat, en az adet, teslim süresi ve varsa kalıp ve numune ücretini yazın.
4. **Teklifi gönder**'e basın. Teklifinizi diğer firmalar göremez.

Verdiğiniz teklifler **Tekliflerim** sayfasındadır.

### Stok ürünü ekleyin (toptancı)

1. **Stok** sayfasında **Ürün ekle**'ye basın.
2. Ürünün adını, stok adedini ve adede göre fiyatlarını yazın.

## 4. Siparişi izleme

Teklif kabul edilince sipariş **Anlaşmalarım** sayfasında açılır. Sayfa her adımda sıranın kimde olduğunu söyler.

| Adım | Kim yapar? | Düğme |
|---|---|---|
| 1. Kapora gönderilir | Alıcı | **Kaporayı gönderdim** |
| 2. Kapora onaylanır | Firma | **Kaporayı aldım** |
| 3. Numune gönderilir (varsa) | Firma | **Numuneyi gönderdim** |
| 4. Numune onaylanır (varsa) | Alıcı | **Numuneyi onayla** ya da **Düzeltme iste** |
| 5. Üretim ya da hazırlık başlar | Firma | **Üretime başladım** / **Hazırlığa başladım** |
| 6. Ürünler teslim edilir | Firma | **Teslim ettim** |
| 7. Teslim onaylanır | Alıcı | **Teslimi onayla** |

- **Site para tutmaz.** Kapora doğrudan firmaya gönderilir; siteye yalnızca kaydı ve dekontu girilir.
- **Ürünleri kontrol etmeden teslimi onaylamayın.** Onaydan sonra itiraz açılamaz.
- **Sorun çıkarsa** sipariş sayfasından **İtiraz aç**'a basın. Sipariş durur, kararı yönetici verir.
- **Sipariş bitince** iki taraf 14 gün içinde birbirine puan verebilir.

## 5. Yöneticiyim

**Yönetim** menüsünden:

- **Başvurular:** Vergi levhasını inceleyip firmayı onaylayın ya da gerekçeyle reddedin.
- **İtirazlar:** İki tarafı okuyup karar verin.
- **Şikâyetler:** Şikâyet edilen ilanı inceleyin, gerekirse kaldırın.
- **Kullanıcılar:** Kullanıcı arayın, gerekirse hesabı askıya alın.
- **İşlem kaydı:** Verilen kararları görün.

## 6. Sık sorulanlar

**Mesajdaki telefon numaram neden "[gizlendi]" görünüyor?**
Anlaşma yapılana kadar telefon ve IBAN gizlenir. Teklif kabul edilince o siparişin sohbetinde paylaşabilirsiniz.

**Teklifimi ya da talebimi kimler görür?**
Teklifi yalnızca talebin sahibi görür. Talebi, ilan açarken seçtiğinize göre herkes ya da yalnızca doğrulanmış firmalar görür.

**"Teklif iste" düğmesini göremiyorum.**
Giriş yaptığınızdan ve **Profil**'de hesap türünüzde **Alıcı**'nın seçili olduğundan emin olun.

**"Benzerlik araması yanıt vermiyor" yazıyor.**
Arama yine çalışır, ama yalnızca yazdığınız sözcüklere bakar. Biraz sonra yeniden arayın.

**Parolamı unuttum.**
Giriş sayfasında **Parolamı unuttum**'a basın; e-postanıza bağlantı gelir.

---

Projeyi kendi bilgisayarında çalıştırmak isteyenler için kurulum adımları: [README.md](README.md#kurulum)
