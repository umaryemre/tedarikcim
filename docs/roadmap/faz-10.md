# Faz 10 – Yönetici Paneli

**Dal:** `faz-10-yonetici` · **Model / efor:** Opus / medium, sonunda Opus / high inceleme · **Önkoşul:** Faz 9

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Roller, Tablolar, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Yöneticinin başvuruları, ilanları, kullanıcıları ve itirazları tek yerden yönettiği, her kararın kayda geçtiği paneli tamamlamak.

## Yapılacaklar

### Yönetici paneli
- [x] Özet: bekleyen başvuru, açık itiraz, yeni şikâyet sayıları
- [x] Doğrulama başvuruları: levhayı görüntüleme, onay, gerekçeli ret
- [x] İlan denetimi: ilan şikâyeti, gerekçeyle yayından kaldırma
- [x] Kullanıcı denetimi: askıya alma ve geri açma
- [x] İşlem kaydı: kişi, işlem ve tarihe göre filtre

### Test ve belge
- [x] Yönetici olmayanın hiçbir panel sayfasına ve işlemine erişemediğini gösteren testler
- [x] Faz sonunda ayrı bir incelemeyle yetki ve durum geçişi denetimi
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-10.md`
- [x] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/yonetim/`, `src/components/yonetim/`, `src/lib/islem-kaydi/`, `supabase/migrations/`

## Kabul ölçütleri

- [x] Her yönetici kararı işlem kaydında kişi, zaman ve gerekçeyle bulunur
- [x] Yayından kaldırılan ilan akışta, aramada ve doğrudan bağlantıda görünmez
- [x] Bekleyen başvuru ve itiraz sayıları gerçek kayıtlarla uyuşur
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Ayrıntılı istatistik panosu, birden fazla yönetici yetki düzeyi, toplu işlem.

## Dört ilke

**Güvenlik**
- [x] `/yonetim` altındaki her sayfa ve işlem yöneticiliği sunucuda yeniden denetler
- [x] İşlem kaydı yalnızca eklenir; yönetici dahil kimse değiştiremez ve silemez
- [x] Askıya alınan kullanıcının açık oturumu da işlem yapamaz

**Performans ve hız**
- [x] Panel listeleri ve işlem kaydı sayfalıdır
- [x] Özet sayıları tek sorguda alınır

**Kullanıcı deneyimi**
- [x] Ret, kaldırma ve askıya alma gerekçesi kullanıcıya açık bir dille gösterilir
- [x] Geri alınamayan yönetici işlemlerinde onay penceresi ve zorunlu gerekçe

**Ön yüz tasarım kalitesi**
- [x] Panel, uygulamanın bileşenlerini kullanır; ayrı bir tema yoktur
- [x] Listeler aynı tablo düzenini kullanır; bekleyen işler en üstte durur
