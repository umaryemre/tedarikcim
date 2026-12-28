# Tasarım ve Fotoğraflar Oturum Kaydı

| | |
|---|---|
| **Tarih** | 28 Aralık 2026 |
| **Model** | Opus 5.6 |
| **Dal** | `claude/tasarim-ve-fotograflar-4c2df8` |
| **Birleştirme isteği** | GitHub'da bu daldan `main`'e açılan istek |

## Yapılanlar

- **Palet:** petrol (ana renk), safran (vurgu), serin nötrler; başarı, uyarı ve hata renkleri aynı aileden. Yazı tipi Archivo. Kurallar `.cursor/rules/tasarim.mdc` içinde güncellendi.
- **Ekranlar:** ana sayfa, menü ve alt bilgi, ilan ve ürün kartları, ayrıntı sayfaları, formlar, boş ve hata halleri, yönetim ekranları, simgeler ve paylaşım görseli.
- **Fotoğraflar:** 56 gerçek fotoğraf (50 ilan ve ürün, 6 ana sayfa), tamamı Wikimedia Commons. Kaynak ve lisanslar [GORSELLER.md](../GORSELLER.md) ile sitedeki `/gorsel-kaynaklari` sayfasında.
- **Betik:** `npm run ornek:gorsel -- --yerel` ya da `--canli` 41 ilana ve 60 ürüne fotoğraf yükler; tekrar çalıştırılabilir.

İşlev, yetki kuralları ve veritabanı değişmedi; yeni paket yok.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `lint`, `typecheck`, `build`, `guvenlik:gizli` | Geçti |
| `npm test` | 541 test geçti |
| `npm run test:yetki` | 327 test geçti |
| `npm run test:e2e` | 37 test geçti |
| 31 ekran, 360 ve 1280 px | Yatay taşma ve kırık görsel yok |
| Lighthouse, telefon | Ana sayfa 100, akış 98, ilan 99, karşılaştırma 100, sipariş 92; erişilebilirlik 100; CLS 0 |
| Fotoğraf yükleme, yerel | 41 ilan ve 60 ürün yüklendi; ikinci çalıştırma değişiklik yapmadı |

`--canli` kipi denenmedi; gerçek telefonda bakılmadı.

## Kararlar ve bilinen eksikler

- Unsplash ve Pexels otomatik isteği engellediği için aşılmadı, Commons kullanıldı.
- Bazı fotoğraflar ürünün benzeridir: paslanmaz boru kaynaklı bir boru parçası, streç film sarılı paletler, sac levha rulo, spor formasında şort yok.
- İş tulumu ve koli bandında küçük marka etiketleri bulanıklaştırıldı.
- Betik yerinde duran fotoğrafı yenilemez: `supabase/ornek-gorseller/` içindeki bir dosya sonradan değişirse önce eski kaydın silinmesi gerekir.
