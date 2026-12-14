# Faz 7 – Sağlamlaştırma

**Dal:** `faz-7-saglamlastirma` · **Model / efor:** Opus / high (denetim), Opus / medium (düzeltmeler) · **Önkoşul:** Faz 1–6

## Amaç

Yeni özellik eklemeden uygulamayı yayına hazır hale getirmek: denetlemek, ölçmek, uç durumları denemek, bulguları kapatmak ve sonuçları raporlamak.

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

### Uçtan uca testler (Playwright)
- [ ] Kayıt → doğrulama başvurusu → yönetici onayı
- [ ] Talep → üç teklif → karşılaştırma → kabul
- [ ] Anlaşma → kapora → numune → üretim → teslim → puanlama
- [ ] İtiraz → yönetici kararı

### Uç durumlar
- [ ] Aynı düğmeye çift basma, iki sekmede aynı işlem, yarıda kesilen yükleme
- [ ] Süresi dolmuş oturumla form gönderme
- [ ] Çok uzun metin, emoji, Türkçe karakter, sıfır ve aşırı büyük sayılar
- [ ] Yavaş bağlantı ve çevrimdışı durum
- [ ] Claude API ve Supabase erişilemezken davranış

### Kullanılabilirlik
- [ ] Projeyi bilmeyen en az iki kişiyle talep açma ve teklif verme denemesi
- [ ] 360 px, 768 px ve 1280 px genişlikte bütün ekranların gezilmesi
- [ ] Yalnızca klavyeyle ve ekran okuyucuyla temel akışlar

### Belge
- [ ] `docs/TEST_RAPORU.md`: yapılan test, beklenen, gerçekleşen, durum
- [ ] `PROJE_MAKALESI.md` ve `README.md` güncellemesi
- [ ] `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-7.md`
- [ ] GitHub: bulgu başına düzenli commit, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`e2e/`, `docs/TEST_RAPORU.md`, `next.config.ts` (başlıklar), `supabase/migrations/` (dizin ve kural düzeltmeleri), bulgulara göre `src/`

## Kabul ölçütleri

- [ ] Kritik ve yüksek önemdeki bulguların tamamı kapatılır; kalanlar gerekçesiyle raporda yazılıdır
- [ ] Dört uçtan uca senaryo arka arkaya üç kez hatasız geçer
- [ ] Lighthouse telefon ölçümünde performans ≥ 85, erişilebilirlik ≥ 95
- [ ] Tarayıcı konsolunda hata yoktur
- [ ] Lint, birim testleri ve build yerelde hatasız geçer

## Kapsam dışı

Yeni özellik, yeniden tasarım, canlı ortama yükleme (Faz 8), yük testi altyapısı.

## Dört ilke

**Güvenlik**
- [ ] Her kapatılan açık için onu yakalayan bir test eklenir
- [ ] Denemeler yalnızca yerel ortamda ve örnek verilerle yapılır

**Performans ve hız**
- [ ] Her iyileştirme önce/sonra ölçümüyle rapora yazılır; ölçümsüz iyileştirme yapılmaz
- [ ] En büyük içerik (LCP) 2,5 sn altında, düzen kayması (CLS) 0,1 altında

**Kullanıcı deneyimi**
- [ ] Her ekranın boş, yükleniyor ve hata hali tek tek görülüp işaretlenir
- [ ] Kullanıcının takıldığı her nokta bulgu olarak kaydedilir

**Ön yüz tasarım kalitesi**
- [ ] Renk, yazı boyutu ve boşlukların tasarım kurallarına uyduğu ekran ekran kontrol edilir
- [ ] Metin kontrastı en az 4,5:1
