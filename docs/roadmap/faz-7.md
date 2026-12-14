# Faz 7 – Anlaşma ve Sipariş

**Dal:** `faz-7-siparis` · **Model / efor:** Opus / high · **Önkoşul:** Faz 6

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Anlaşma durumları, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Kabul edilen teklifi, kapora ve numune adımlarıyla baştan sona izlenebilir bir siparişe dönüştürmek.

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

### Test ve belge
- [ ] Bir siparişi iki hesapla baştan sona yürüten deneme
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-7.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/lib/anlasma/`, `src/app/(uygulama)/anlasmalar/`, `src/components/anlasma/`, `supabase/migrations/`

## Kabul ölçütleri

- [ ] Bir sipariş anlaşıldıdan tamamlandıya kadar yürür; her adım zaman çizelgesinde görünür
- [ ] Sırası gelmeyen taraf, isteği elle gönderse de durumu değiştiremez
- [ ] Aynı geçişe iki kez basılması ikinci bir olay kaydı oluşturmaz
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Mesajlaşma ve bildirim (Faz 8), itirazın karara bağlanması (Faz 9), platform üzerinden ödeme, kargo takibi, fatura.

## Dört ilke

**Güvenlik**
- [ ] Durum yalnızca sunucudaki geçiş işleviyle değişir; tabloya doğrudan güncelleme RLS ile kapalı
- [ ] Dekont özel depoda; yalnızca iki taraf ve itiraz varsa yönetici süreli bağlantıyla açar

**Performans ve hız**
- [ ] Anlaşma listesi sayfalıdır; taraf ve durum sütunlarında dizin vardır
- [ ] Sipariş ekranı anlaşma, kapora ve olayları tek sorguda alır

**Kullanıcı deneyimi**
- [ ] Her durumda tek cümleyle "şimdi ne olacak, sıra kimde" bilgisi
- [ ] Platformun para tutmadığı, kapora adımında açıkça yazılır

**Ön yüz tasarım kalitesi**
- [ ] Adım çubuğu tek bileşendir; telefonda dikey, geniş ekranda yatay
- [ ] Durumlar renk yanında simge ve metinle de anlatılır
