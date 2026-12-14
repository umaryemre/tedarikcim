# Faz 1 Oturum Kaydı – Teknik Altyapı

| | |
|---|---|
| **Tarih** | 14 Aralık 2026 |
| **Model / efor** | Opus 5.5 |
| **Dal** | `faz-1-altyapi` |
| **Birleştirme isteği** | https://github.com/umaryemre/tedarikcim/pull/5 |

## Yapılanlar

- Paketler yükseltildi: Next.js 16.5.1, Tailwind CSS 4.3.5, ESLint 10.17.0.
- shadcn/ui: `button`, `card`, `skeleton`; tek palet `globals.css` içinde, yalnızca açık tema.
- Türkçe tanıtım sayfası, hata ve 404 ekranları; ortak `BosDurum`, `HataDurumu`, `Yukleniyor`.
- Yerel Supabase: veritabanı, kimlik, API, dosya ve e-posta kutusu açık. Studio, edge runtime, analytics kapalı; realtime Faz 8'de açılacak.
- Vitest (5 test), `typecheck` komutu, yalnızca okuma yetkili GitHub Actions.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 5 test geçti |
| `npm run db:baslat` | Açıldı; kimlik ucu ve e-posta kutusu yanıt verdi, durdurup yeniden başlatma denendi |
| Tarayıcı | 360 px ve 1280 px; yatay kaydırma yok, klavyeyle odak ve Enter çalıştı, hata ve 404 ekranları görüldü |
| GitHub Actions | Geçti |

## Sonraki fazları etkileyen kararlar

- **Geçişlerde tablo başına açık `grant` yazılmalı.** Yerelde `auto_expose_new_tables: false`; canlı projedeki "yeni tablolara otomatik API erişimi kapalı" ayarıyla aynıdır. Denendi: yeni tabloda `anon`, `authenticated` ve `service_role` okuyamaz.
- **Geçişlerde RLS açıkça açılmalı.** Canlı projedeki "yeni tablolarda otomatik RLS" ayarının yerel yapılandırmada karşılığı yoktur; yerelde yeni tablo RLS kapalı gelir.
- Supabase komut satırı 3.6 `config.toml` yerine `config.jsonc` üretir; proje bunu kullanır.
- API tek istekte en çok 100 satır döndürür (`max_rows`), dosya sınırı 10 MB'tır.
- Kökteki `AGENTS.md` dosyasını `next dev` üretir ve günceller (Next.js belgelerinin yeri, güvenlik yükseltmesi uyarıları); elle düzenlenmez. Proje kuralları `CLAUDE.md` içindedir.

## Kalanlar

- Canlı Supabase projesine bağlanılmadı; `.env.example` içindeki değişkenleri kod henüz okumuyor.
