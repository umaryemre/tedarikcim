# Faz 14 – Testler ve Uç Durumlar

**Dal:** `faz-14-testler` · **Model / efor:** Opus / medium · **Önkoşul:** Faz 13

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Roller, Anlaşma durumları, Sayfa haritası · `.cursor/rules/` → `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Temel akışları baştan sona otomatik denemek, uç durumları zorlamak, gerçek kişilerle denemek ve sonuçları raporlamak (formun D-c maddesi).

## Yapılacaklar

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

### Test ve belge
- [ ] `docs/TEST_RAPORU.md`: yapılan test, beklenen, gerçekleşen, durum
- [ ] `PROJE_MAKALESI.md` ve `README.md` güncellemesi
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-14.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`e2e/`, `docs/TEST_RAPORU.md`, `PROJE_MAKALESI.md`, `README.md`, bulgulara göre `src/`

## Kabul ölçütleri

- [ ] Dört uçtan uca senaryo arka arkaya üç kez hatasız geçer
- [ ] Tarayıcı konsolunda hata yoktur
- [ ] Bulunan her hata raporda kapatıldı ya da gerekçesiyle ertelendi olarak yazılıdır
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Yeni özellik, yeniden tasarım, canlı ortama yükleme (Faz 16).

## Dört ilke

**Güvenlik**
- [ ] Testler yalnızca örnek hesap ve verilerle çalışır
- [ ] Yetkisiz erişim denemesi uçtan uca testlerde de bulunur

**Performans ve hız**
- [ ] Testler birbirinden bağımsızdır ve paralel çalışabilir
- [ ] Yavaş bağlantıda sayfanın kullanılabilir olma süresi rapora yazılır

**Kullanıcı deneyimi**
- [ ] Her ekranın boş, yükleniyor ve hata hali tek tek görülüp işaretlenir
- [ ] Kullanıcının takıldığı her nokta bulgu olarak kaydedilir

**Ön yüz tasarım kalitesi**
- [ ] Renk, yazı boyutu ve boşlukların tasarım kurallarına uyduğu ekran ekran kontrol edilir
- [ ] Üç ekran genişliğinde taşan ya da üst üste binen öğe kalmaz
