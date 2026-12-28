# Teslim Kontrol Listesi

Hocanın "Proje Künyesi ve Teslim Formu"ndaki A–F maddelerinin tek tek kontrolü. Eşleşmenin kaynağı ana planın "Hocanın formuyla eşleşme" bölümüdür. Faz 16'da (22 Aralık 2026) depo üzerinden denetlendi; **"Kullanıcı"** sütunu dolu olan satırlar canlı hesap, alan adı ya da kişisel bilgi gerektirir ve teslimden önce hesap sahibi tarafından tamamlanır.

| Madde | İstenen | Karşılığı | Durum | Kullanıcı |
|---|---|---|---|---|
| Kapak | Okul, bölüm, program, ders, danışman, öğrenci | [README.md](../README.md) üst bölümü ve künye tablosu | Hazır | Öğrenci bilgileri doğrulanır |
| A | Proje dosyası: künye, klasör yapısı, GitHub bağlantısı, belge yapısı | [README.md](../README.md), [KOD_HARITASI.md](KOD_HARITASI.md), [SOZLESME.md](SOZLESME.md) | Hazır; `npm run belge:baglanti` depo içi bağlantıları denetler (CI'da) | Künyeye canlı adres ve teslim tarihi |
| B | Makale: problem, çözüm mimarisi, hedef kitle, kazanımlar | [PROJE_MAKALESI.md](../PROJE_MAKALESI.md) | Hazır | — |
| C-a, C-c | Faz faz yol haritası, yapılacaklar listesi biçiminde | [docs/roadmap/](roadmap/) `faz-0.md` … `faz-16.md` | Hazır (17 faz) | — |
| C-b | Teknolojiler ve kesin sürümler | [TEKNOLOJILER.md](TEKNOLOJILER.md), `package.json` (kesin sürümler), `package-lock.json` | Hazır | — |
| C-d | Dört ilke (güvenlik, performans, kullanıcı deneyimi, tasarım) | [.cursor/rules/](../.cursor/rules/) dört dosya; her faz dosyasında "Dört ilke" bölümü | Hazır | — |
| C-e | GitHub: her faz ayrı dal ve birleştirme isteği, düzenli commit | github.com/umaryemre/tedarikcim: 19 birleştirme isteği (Faz 0–15 ve belge dalları) + Faz 16 isteği; Türkçe `feat:`/`fix:`/`docs:` commit'leri | Faz 16 isteği birleşince tamam | Faz 16 isteğinin birleştirilmesi |
| D-a | Her faz ayrı sohbet; oturum kayıtları | [docs/oturumlar/](oturumlar/) `faz-0.md` … `faz-16.md` (model, efor, kararlar, rapor) | Hazır | — |
| D-b | Yerelde hatasız çalışma | Her faz sonunda lint, typecheck, test, yetki testi, build; CI aynılarını çalıştırır | Hazır (Faz 16 sonuçları [oturum kaydında](oturumlar/faz-16.md)) | — |
| D-c | Testler ve uç durumlar | [TEST_RAPORU.md](TEST_RAPORU.md): güvenlik, performans, uçtan uca, uç durumlar, ekran ve erişilebilirlik | Hazır; gerçek kişilerle deneme kullanıcıda | Kullanılabilirlik denemesi (TEST_RAPORU, Faz 14) |
| E | Yayına hazır | [YAYIN.md](YAYIN.md): ortam değişkenleri, adımlar, geri dönüş; ortam denetimi, gizli anahtar taraması, yasal ve hata sayfaları | Hazır | Yasal metinlerin hukukçu okuması |
| F | Canlıda: kendi alan adı, SSL, gerçek sunucu | [YAYIN.md](YAYIN.md) 3–6. bölümler; `vercel.json`, `npm run canli:ornek-veri`, `scripts/canli-denetim.sql`, `npm run canli:duman`, `npm run test:canli` (hepsi yerelde prova edildi) | Canlıda: https://tedarikcim.vercel.app (Vercel alt alan adı, SSL açık) | Kendi alan adı alınmadı |

## Teslimden önce son kontrol (kullanıcı)

1. [ ] [YAYIN.md](YAYIN.md) 4. bölümdeki canlıya geçiş listesi tamam; [TEST_RAPORU.md](TEST_RAPORU.md) "Canlı test sonuçları" tablosu dolu.
2. [x] README künyesi: **Canlı Sunucu (Demo) URL** ve **Teslim Tarihi** yazıldı; öğrenci bilgileri doğru.
3. [ ] `npm run belge:baglanti -- --dis` → `0 sorun` (README'deki her bağlantı çalışır, canlı adres dahil).
4. [ ] Canlı sitede örnek veri şeridi görünüyor; sunum hesabı ve parolası parola yöneticisinde ([SUNUM.md](SUNUM.md)).
5. [ ] `v1.0.0` etiketi `main`'de (YAYIN.md 6. bölüm).
6. [ ] Supabase projesi duraklatılmamış (sunumdan bir gün önce).
