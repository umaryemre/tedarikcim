# Tedarikçim

Alıcıyı üretici ve toptancıyla buluşturan Türkçe B2B platform. Next.js (App Router) + TypeScript + Tailwind; veritabanı Supabase, yapay zekâ önerileri Venice API.

## Önce oku

Üzerinde çalışılan fazın dosyasını aç: `docs/roadmap/faz-N.md`. Başındaki "Önce oku" satırı gereken belge ve bölümleri söyler; yalnızca onları oku.

- Ana planı (`docs/roadmap/PLAN.md`), diğer faz dosyalarını ve eski oturum kayıtlarını açma.
- Kod tabanını tarama; dosya yerleri `docs/KOD_HARITASI.md` içindedir. Yalnızca değiştireceğin dosyaları oku.
- Uzun komut çıktısının sadece ilgili satırlarını al. Faz raporu en fazla 10 satırdır.

## Dört ilke

Ayrıntılı kurallar `.cursor/rules/` altındadır; faz dosyasının gösterdiği kadarını oku.

- **Güvenlik** (`guvenlik.mdc`): her tabloda RLS, yetki sunucuda, her girdi Zod ile, gizli anahtar depoya girmez
- **Performans** (`performans.mdc`): sunucu bileşeni varsayılan, listeler sayfalı, sorgulanan alanda dizin
- **Kullanıcı deneyimi** (`kullanici-deneyimi.mdc`): boş, yükleniyor ve hata hali; Türkçe alan hataları; telefonda kullanılabilir
- **Tasarım** (`tasarim.mdc`): tek palet, tek yazı tipi, shadcn bileşenleri, erişilebilirlik

## Çalışma kuralları

- Her faz ayrı dal (`faz-N-...`) ve `main`'e birleştirme isteği. Commit mesajları Türkçe: `feat:`, `fix:`, `docs:`, `chore:`.
- Faz dosyasının "Kapsam dışı" bölümündekileri yapma.
- Bir kutuyu yalnızca iş bitip denetlendiyse işaretle.
- Faz sonunda `npm run lint` ve `npm run build` geçmeli (test altyapısı kurulduktan sonra testler de).
- Faz sonunda `docs/KOD_HARITASI.md`, gerekirse `docs/SOZLESME.md` güncellenir; `docs/oturumlar/faz-N.md` yazılır.
- Yeni paket eklenince `docs/TEKNOLOJILER.md` dosyasına sürümü ve nedeniyle yazılır.
