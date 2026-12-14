# Faz 5 – Güven

**Dal:** `faz-5-guven` · **Model / efor:** Opus / medium, sonunda Opus / high inceleme · **Önkoşul:** Faz 4

## Amaç

Firmaların birbirine güvenmesini sağlayan parçaları tamamlamak: karşılıklı puanlama, itiraz süreci, yönetici paneli ve işlem kaydı.

## Yapılacaklar

### Puanlama
- [ ] Yalnızca tamamlanmış anlaşmada, taraf başına bir kez puan verme
- [ ] Üretici/toptancı için: kalite, zamanında teslim, iletişim (1–5)
- [ ] Alıcı için: ödeme, iletişim (1–5)
- [ ] İsteğe bağlı kısa yorum
- [ ] İki taraf da puanlayana ya da 14 gün dolana kadar puanların gizli kalması (misilleme önlemi)
- [ ] Profilde ortalamalar, puan sayısı ve tamamlanan iş sayısı (hesap birim testli)

### İtiraz
- [ ] Anlaşmadan itiraz açma: neden, açıklama, ek dosya
- [ ] İtiraz açıkken sipariş adımlarının durması
- [ ] Karşı tarafın yanıt vermesi
- [ ] Yöneticinin yazışma, sipariş geçmişi ve dekontu tek ekranda görmesi
- [ ] Gerekçeli karar: sürdür, iptal et, tamamlandı say; kararın iki tarafa bildirilmesi

### Yönetici paneli
- [ ] Özet: bekleyen başvuru, açık itiraz, yeni şikâyet sayıları
- [ ] Doğrulama başvuruları: levhayı görüntüleme, onay, gerekçeli ret
- [ ] İlan denetimi: ilan şikâyeti, gerekçeyle yayından kaldırma
- [ ] Kullanıcı denetimi: askıya alma ve geri açma
- [ ] İşlem kaydı: kişi, işlem ve tarihe göre filtre

### Test ve belge
- [ ] Puanlama ve itiraz kuralları için birim testleri; yönetici olmayanın panele erişememe testi
- [ ] Faz sonunda ayrı bir incelemeyle yetki ve durum geçişi denetimi
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-5.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/yonetim/`, `src/app/(uygulama)/anlasmalar/[id]/`, `src/app/(uygulama)/firma/`, `src/components/puan/`, `src/components/yonetim/`, `src/lib/puan/`, `src/lib/itiraz/`, `src/lib/islem-kaydi/`, `supabase/migrations/`

## Kabul ölçütleri

- [ ] İtiraz açılır, sipariş durur, yönetici gerekçeli karar verir, iki taraf da kararı görür
- [ ] Tamamlanmamış ya da tarafı olunmayan anlaşmaya puan verilemez; ikinci puan reddedilir
- [ ] Verilen puan firma profilindeki ortalamaya yansır
- [ ] Her yönetici kararı işlem kaydında kişi, zaman ve gerekçeyle bulunur
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Yapay zekâ ile itiraz kararı, para iadesi, puana itiraz süreci, ayrıntılı istatistik panosu.

## Dört ilke

**Güvenlik**
- [ ] `/yonetim` altındaki her sayfa ve işlem yöneticiliği sunucuda yeniden denetler
- [ ] İşlem kaydı yalnızca eklenir; yönetici dahil kimse değiştiremez ve silemez
- [ ] Yönetici yazışmaları yalnızca itiraz açılmış anlaşmada okur; bu erişim de kayda geçer
- [ ] Askıya alınan kullanıcının açık oturumu da işlem yapamaz

**Performans ve hız**
- [ ] Puan ortalaması ve iş sayısı profilde saklanır, her görüntülemede yeniden hesaplanmaz
- [ ] Panel listeleri ve işlem kaydı sayfalıdır

**Kullanıcı deneyimi**
- [ ] Ret, kaldırma ve askıya alma gerekçesi kullanıcıya açık bir dille gösterilir
- [ ] Geri alınamayan yönetici işlemlerinde onay penceresi ve zorunlu gerekçe

**Ön yüz tasarım kalitesi**
- [ ] Panel, uygulamanın bileşenlerini kullanır; ayrı bir tema yoktur
- [ ] Yıldızlı puan klavyeyle verilebilir ve sayı olarak da yazılır
