# Faz 13 – Güvenlik ve Performans Denetimi

**Dal:** `faz-13-denetim` · **Model / efor:** Opus / high · **Önkoşul:** Faz 12

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Roller, Tablolar · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`

## Amaç

Yeni özellik eklemeden uygulamanın güvenliğini denemek, hızını ölçmek ve bulguları kapatmak.

## Yapılacaklar

### Güvenlik denetimi
- [ ] Bütün tablolarda RLS'in dört rol ve oturumsuz ziyaretçiyle yeniden denenmesi
- [ ] Kimlik değiştirerek başkasının kaydına erişme denemeleri (teklif, anlaşma, mesaj, dekont)
- [ ] XSS, SQL enjeksiyonu, komut enjeksiyonu ve sahte dosya türü denemeleri
- [ ] Güvenlik başlıkları (CSP, HSTS, `X-Content-Type-Options`) ve çerez ayarları
- [ ] `npm audit` ve depo geçmişinde gizli anahtar taraması

### Performans ölçümü
- [ ] Akış, gönderi ayrıntısı, karşılaştırma ve sipariş ekranında Lighthouse ölçümü
- [ ] Büyük örnek veriyle (10.000 gönderi) yavaş sorguların `explain analyze` ile bulunması
- [ ] İstemciye giden paket boyutunun incelenmesi, gereksiz istemci kodunun çıkarılması

### Test ve belge
- [ ] `docs/TEST_RAPORU.md`: güvenlik ve performans bulguları, önce/sonra değerleri
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-13.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`docs/TEST_RAPORU.md`, `next.config.ts` (başlıklar), `supabase/migrations/` (dizin ve kural düzeltmeleri), bulgulara göre `src/`

## Kabul ölçütleri

- [ ] Kritik ve yüksek önemdeki bulguların tamamı kapatılır; kalanlar gerekçesiyle raporda yazılıdır
- [ ] Lighthouse telefon ölçümünde performans ≥ 85, erişilebilirlik ≥ 95
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Uçtan uca testler ve kullanılabilirlik (Faz 14), yeni özellik, yük testi altyapısı.

## Dört ilke

**Güvenlik**
- [ ] Her kapatılan açık için onu yakalayan bir test eklenir
- [ ] Denemeler yalnızca yerel ortamda ve örnek verilerle yapılır

**Performans ve hız**
- [ ] Her iyileştirme önce/sonra ölçümüyle rapora yazılır; ölçümsüz iyileştirme yapılmaz
- [ ] En büyük içerik (LCP) 2,5 sn altında, düzen kayması (CLS) 0,1 altında

**Kullanıcı deneyimi**
- [ ] Güvenlik düzeltmeleri olağan kullanımı bozmaz; ilgili akış yeniden denenir
- [ ] Hız sınırına takılan kullanıcı ne kadar bekleyeceğini görür

**Ön yüz tasarım kalitesi**
- [ ] Metin kontrastı en az 4,5:1
- [ ] Görsel ve yazı yüklenirken düzen kaymaz
