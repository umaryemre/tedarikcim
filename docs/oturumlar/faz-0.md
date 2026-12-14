# Faz 0 Oturum Kaydı – Kurulum

| | |
|---|---|
| **Tarih** | 14 Aralık 2026 (belgelerin tamamlandığı oturum) |
| **Model / efor** | Opus 5.5 (oturumun ilk okuma adımları Sonnet 5.5 ile başladı) |
| **Dal** | `faz-0-kurulum` |
| **Birleştirme isteği** | https://github.com/umaryemre/tedarikcim/pull/1 |

## Yapılanlar

**Önceki adımlarda:** Next.js iskeleti, ana plan, kapak künyeli `README.md`, proje makalesi.

**Bu oturumda:**
- Ana plan ve faz dosyaları `docs/plan/` klasöründe toplandı; dokuz fazın her biri için ayrı yapılacaklar listesi yazıldı.
- `docs/TEKNOLOJILER.md`: kurulu paketlerin kesin sürümleri, eklenecek paketler, seçim nedenleri.
- `.cursor/rules/`: güvenlik, performans, kullanıcı deneyimi ve tasarım kuralları; kökte `CLAUDE.md`.
- `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md`.
- `README.md`: klasör hiyerarşisi ve belge tablosu depodaki duruma göre düzeltildi.

**Sonraki düzenleme (14 Aralık 2026):** Danışmanın en az 10 faz istemesi üzerine yol haritası Faz 0 ve 16 faza bölündü; `docs/plan/` klasörünün adı `docs/roadmap/` oldu.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint` | Geçti |
| `npm run build` | Geçti |
| Testler | Yok; test altyapısı henüz kurulmadı |

## Kalanlar

- Teknik altyapı: shadcn/ui, Supabase yapılandırması, `.env.example`, Vitest, GitHub Actions, Türkçe başlangıç sayfası. Kullanıcının kararıyla bu oturumun dışında bırakıldı; sonradan ayrı bir faz oldu: [faz-1.md](../roadmap/faz-1.md).
- Künyedeki teslim tarihi. (Öğrenci ve ders bilgileri sonradan eklendi.)

## Açık sorular

- Faz 12'deki benzerlik araması için vektör modeli seçilmedi; Türkçe metinlerle denenerek karar verilecek.
