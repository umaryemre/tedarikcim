# Faz 10 – Yönetici Paneli

**Dal:** `faz-10-yonetici` · **Model / efor:** Opus / medium, sonunda Opus / high inceleme · **Önkoşul:** Faz 9

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Roller, Tablolar, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Yöneticinin başvuruları, ilanları, kullanıcıları ve itirazları tek yerden yönettiği, her kararın kayda geçtiği paneli tamamlamak.

## Yapılacaklar

### Yönetici paneli
- [ ] Özet: bekleyen başvuru, açık itiraz, yeni şikâyet sayıları
- [ ] Doğrulama başvuruları: levhayı görüntüleme, onay, gerekçeli ret
- [ ] İlan denetimi: ilan şikâyeti, gerekçeyle yayından kaldırma
- [ ] Kullanıcı denetimi: askıya alma ve geri açma
- [ ] İşlem kaydı: kişi, işlem ve tarihe göre filtre

### Test ve belge
- [ ] Yönetici olmayanın hiçbir panel sayfasına ve işlemine erişemediğini gösteren testler
- [ ] Faz sonunda ayrı bir incelemeyle yetki ve durum geçişi denetimi
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-10.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/yonetim/`, `src/components/yonetim/`, `src/lib/islem-kaydi/`, `supabase/migrations/`

## Kabul ölçütleri

- [ ] Her yönetici kararı işlem kaydında kişi, zaman ve gerekçeyle bulunur
- [ ] Yayından kaldırılan ilan akışta, aramada ve doğrudan bağlantıda görünmez
- [ ] Bekleyen başvuru ve itiraz sayıları gerçek kayıtlarla uyuşur
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Ayrıntılı istatistik panosu, birden fazla yönetici yetki düzeyi, toplu işlem.

## Dört ilke

**Güvenlik**
- [ ] `/yonetim` altındaki her sayfa ve işlem yöneticiliği sunucuda yeniden denetler
- [ ] İşlem kaydı yalnızca eklenir; yönetici dahil kimse değiştiremez ve silemez
- [ ] Askıya alınan kullanıcının açık oturumu da işlem yapamaz

**Performans ve hız**
- [ ] Panel listeleri ve işlem kaydı sayfalıdır
- [ ] Özet sayıları tek sorguda alınır

**Kullanıcı deneyimi**
- [ ] Ret, kaldırma ve askıya alma gerekçesi kullanıcıya açık bir dille gösterilir
- [ ] Geri alınamayan yönetici işlemlerinde onay penceresi ve zorunlu gerekçe

**Ön yüz tasarım kalitesi**
- [ ] Panel, uygulamanın bileşenlerini kullanır; ayrı bir tema yoktur
- [ ] Listeler aynı tablo düzenini kullanır; bekleyen işler en üstte durur
