# Faz 7 – Anlaşma ve Sipariş

**Dal:** `faz-7-siparis` · **Model / efor:** Opus / high · **Önkoşul:** Faz 6

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Anlaşma durumları, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Kabul edilen teklifi, kapora ve numune adımlarıyla baştan sona izlenebilir bir siparişe dönüştürmek.

## Yapılacaklar

### Durum makinesi
- [x] Durumlar: anlaşıldı → kapora gönderildi → kapora onaylandı → numune gönderildi → numune onaylandı → üretimde → teslim edildi → tamamlandı
- [x] İptal ve itiraz dalları; hangi aşamadan kimin açabileceği
- [x] Geçiş tablosu: her geçişi hangi tarafın yapabileceği tek yerde tanımlı
- [x] Numune istenmeyen anlaşmada numune adımlarının atlanması
- [x] Geçişin veritabanında kilitle yapılması ve `anlasma_olaylari` tablosuna yazılması
- [x] Bütün izinli ve izinsiz geçişler için birim testleri

### Kapora ve numune
- [x] Kapora tutarının üreticinin oranından hesaplanması; oranın anlaşma anında sabitlenmesi
- [x] Alıcı: "gönderdim" kaydı ve dekont yükleme
- [x] Üretici: "aldım" onayı ya da "ulaşmadı" bildirimi
- [x] Numune gönderildi, onaylandı, düzeltme istendi adımları

### Sipariş ekranı
- [x] Adım çubuğu: tamamlanan, şimdiki ve sonraki adım; sıranın kimde olduğu
- [x] Yalnızca sırası gelen tarafa görünen eylem düğmesi
- [x] Zaman çizelgesi: kim, ne zaman, hangi adımı yaptı
- [x] "Anlaşmalarım" listesi (bende bekleyenler önde)

### Test ve belge
- [x] Bir siparişi iki hesapla baştan sona yürüten deneme
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-7.md`
- [x] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/lib/anlasma/`, `src/app/(uygulama)/anlasmalar/`, `src/components/anlasma/`, `supabase/migrations/`

## Kabul ölçütleri

- [x] Bir sipariş anlaşıldıdan tamamlandıya kadar yürür; her adım zaman çizelgesinde görünür
- [x] Sırası gelmeyen taraf, isteği elle gönderse de durumu değiştiremez
- [x] Aynı geçişe iki kez basılması ikinci bir olay kaydı oluşturmaz
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Mesajlaşma ve bildirim (Faz 8), itirazın karara bağlanması (Faz 9), platform üzerinden ödeme, kargo takibi, fatura.

## Dört ilke

**Güvenlik**
- [x] Durum yalnızca sunucudaki geçiş işleviyle değişir; tabloya doğrudan güncelleme RLS ile kapalı
- [x] Dekont özel depoda; yalnızca iki taraf ve itiraz varsa yönetici süreli bağlantıyla açar

**Performans ve hız**
- [x] Anlaşma listesi sayfalıdır; taraf ve durum sütunlarında dizin vardır
- [x] Sipariş ekranı anlaşma, kapora ve olayları tek sorguda alır

**Kullanıcı deneyimi**
- [x] Her durumda tek cümleyle "şimdi ne olacak, sıra kimde" bilgisi
- [x] Platformun para tutmadığı, kapora adımında açıkça yazılır

**Ön yüz tasarım kalitesi**
- [x] Adım çubuğu tek bileşendir; telefonda dikey, geniş ekranda yatay
- [x] Durumlar renk yanında simge ve metinle de anlatılır
