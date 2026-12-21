# Faz 14 – Testler ve Uç Durumlar

**Dal:** `faz-14-testler` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 13

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Roller, Anlaşma durumları, Sayfa haritası · `.cursor/rules/` → `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Temel akışları baştan sona otomatik denemek, uç durumları zorlamak, gerçek kişilerle denemek ve sonuçları raporlamak (formun D-c maddesi).

## Yapılacaklar

### Uçtan uca testler (Playwright)
- [x] Kayıt → doğrulama başvurusu → yönetici onayı
- [x] Talep → üç teklif → karşılaştırma → kabul
- [x] Anlaşma → kapora → numune → üretim → teslim → puanlama
- [x] İtiraz → yönetici kararı

### Uç durumlar
- [x] Aynı düğmeye çift basma, iki sekmede aynı işlem, yarıda kesilen yükleme
- [x] Süresi dolmuş oturumla form gönderme
- [x] Çok uzun metin, emoji, Türkçe karakter, sıfır ve aşırı büyük sayılar
- [x] Yavaş bağlantı ve çevrimdışı durum
- [x] Claude API ve Supabase erişilemezken davranış

### Kullanılabilirlik
- [ ] Projeyi bilmeyen en az iki kişiyle talep açma ve teklif verme denemesi — *kullanıcı yapmalı; yönerge ve tablo `docs/TEST_RAPORU.md` içinde*
- [x] 360 px, 768 px ve 1280 px genişlikte bütün ekranların gezilmesi
- [ ] Yalnızca klavyeyle ve ekran okuyucuyla temel akışlar — *klavye yapıldı; gerçek ekran okuyucu denemesi kullanıcı yapmalı (erişilebilirlik ağacı ve axe otomatik denetlendi)*

### Test ve belge
- [x] `docs/TEST_RAPORU.md`: yapılan test, beklenen, gerçekleşen, durum
- [x] `PROJE_MAKALESI.md` ve `README.md` güncellemesi
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-14.md`
- [x] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`e2e/`, `docs/TEST_RAPORU.md`, `PROJE_MAKALESI.md`, `README.md`, bulgulara göre `src/`

## Kabul ölçütleri

- [x] Dört uçtan uca senaryo arka arkaya üç kez hatasız geçer
- [x] Tarayıcı konsolunda hata yoktur
- [x] Bulunan her hata raporda kapatıldı ya da gerekçesiyle ertelendi olarak yazılıdır
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Yeni özellik, yeniden tasarım, canlı ortama yükleme (Faz 16).

## Dört ilke

**Güvenlik**
- [x] Testler yalnızca örnek hesap ve verilerle çalışır
- [x] Yetkisiz erişim denemesi uçtan uca testlerde de bulunur

**Performans ve hız**
- [x] Testler birbirinden bağımsızdır ve paralel çalışabilir
- [x] Yavaş bağlantıda sayfanın kullanılabilir olma süresi rapora yazılır

**Kullanıcı deneyimi**
- [x] Her ekranın boş, yükleniyor ve hata hali tek tek görülüp işaretlenir
- [ ] Kullanıcının takıldığı her nokta bulgu olarak kaydedilir — *testlerin bulduğu noktalar kaydedildi; gerçek kişilerle deneme kullanıcı yapmalı*

**Ön yüz tasarım kalitesi**
- [x] Renk, yazı boyutu ve boşlukların tasarım kurallarına uyduğu ekran ekran kontrol edilir
- [x] Üç ekran genişliğinde taşan ya da üst üste binen öğe kalmaz
