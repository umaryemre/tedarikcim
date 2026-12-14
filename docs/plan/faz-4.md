# Faz 4 – Anlaşma ve İletişim

**Dal:** `faz-4-anlasma` · **Model / efor:** Opus / high (durum makinesi, mesajlaşma), Opus / medium (ekranlar) · **Önkoşul:** Faz 3

## Amaç

Kabul edilen teklifi baştan sona izlenebilir bir siparişe dönüştürmek; tarafların sistem içinden haberleşmesini sağlamak.

## Yapılacaklar

### Durum makinesi
- [ ] Durumlar: anlaşıldı → kapora gönderildi → kapora onaylandı → numune gönderildi → numune onaylandı → üretimde → teslim edildi → tamamlandı
- [ ] İptal ve itiraz dalları; hangi aşamadan kimin açabileceği
- [ ] Geçiş tablosu: her geçişi hangi tarafın yapabileceği tek yerde tanımlı
- [ ] Numune istenmeyen anlaşmada numune adımlarının atlanması
- [ ] Geçişin veritabanında kilitle yapılması ve `anlasma_olaylari` tablosuna yazılması
- [ ] Bütün izinli ve izinsiz geçişler için birim testleri

### Kapora ve numune
- [ ] Kapora tutarının üreticinin oranından hesaplanması; oranın anlaşma anında sabitlenmesi
- [ ] Alıcı: "gönderdim" kaydı ve dekont yükleme
- [ ] Üretici: "aldım" onayı ya da "ulaşmadı" bildirimi
- [ ] Numune gönderildi, onaylandı, düzeltme istendi adımları

### Sipariş ekranı
- [ ] Adım çubuğu: tamamlanan, şimdiki ve sonraki adım; sıranın kimde olduğu
- [ ] Yalnızca sırası gelen tarafa görünen eylem düğmesi
- [ ] Zaman çizelgesi: kim, ne zaman, hangi adımı yaptı
- [ ] "Anlaşmalarım" listesi (bende bekleyenler önde)

### Mesajlaşma ve bildirim
- [ ] Teklif ve anlaşma bazlı sohbet, anlık ileti (Supabase Realtime)
- [ ] Anlaşma öncesi mesajlarda telefon ve IBAN maskeleme (saf işlev, birim testli)
- [ ] Bildirimler: yeni teklif, kabul/ret, durum değişikliği, yeni mesaj
- [ ] Okunmamış sayacı, tümünü okundu yapma

### Test ve belge
- [ ] Bir siparişi iki hesapla baştan sona yürüten deneme
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-4.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/lib/anlasma/`, `src/lib/mesaj/`, `src/lib/bildirim/`, `src/app/(uygulama)/anlasmalar/`, `src/app/(uygulama)/mesajlar/`, `src/app/(uygulama)/bildirimler/`, `src/components/anlasma/`, `src/components/mesaj/`, `supabase/migrations/`

## Kabul ölçütleri

- [ ] Bir sipariş anlaşıldıdan tamamlandıya kadar yürür; her adım zaman çizelgesinde görünür
- [ ] Sırası gelmeyen taraf, isteği elle gönderse de durumu değiştiremez
- [ ] Aynı geçişe iki kez basılması ikinci bir olay kaydı oluşturmaz
- [ ] Maskeleme boşluk, tire, nokta ve `+90` ile yazılmış numaraları yakalar; adet ve fiyatları bozmaz
- [ ] İki tarayıcıda mesaj, sayfa yenilenmeden görünür
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Platform üzerinden ödeme, kargo takibi, fatura, e-posta/SMS bildirimi, sesli ve görüntülü görüşme, itirazın karara bağlanması (Faz 5).

## Dört ilke

**Güvenlik**
- [ ] Durum yalnızca sunucudaki geçiş işleviyle değişir; tabloya doğrudan güncelleme RLS ile kapalı
- [ ] Dekont özel depoda; yalnızca iki taraf ve itiraz varsa yönetici süreli bağlantıyla açar
- [ ] Maskeleme sunucuda, kayıttan önce yapılır; ham numara karşı tarafa hiç gitmez
- [ ] Mesaj göndermede hız sınırı; Realtime kanalları da yetki kontrolünden geçer

**Performans ve hız**
- [ ] Mesajlar sondan başa sayfalanır; sohbet açılışında en fazla 50 mesaj
- [ ] Yalnızca açık sohbetin kanalı dinlenir, sayfadan çıkınca bırakılır

**Kullanıcı deneyimi**
- [ ] Her durumda tek cümleyle "şimdi ne olacak, sıra kimde" bilgisi
- [ ] Gönderilemeyen mesaj kaybolmaz, "yeniden gönder" sunulur
- [ ] Platformun para tutmadığı, kapora adımında açıkça yazılır

**Ön yüz tasarım kalitesi**
- [ ] Adım çubuğu tek bileşendir; telefonda dikey, geniş ekranda yatay
- [ ] Durumlar renk yanında simge ve metinle de anlatılır
