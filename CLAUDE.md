# Tedarikçim

Alıcıyı üretici ve toptancıyla buluşturan Türkçe B2B platform. Next.js (App Router) + TypeScript + Tailwind; Supabase ve Claude API sonraki fazlarda eklenir.

## Önce oku

1. `docs/SOZLESME.md`: klasör düzeni, adlandırma, roller, tablolar, sayfa haritası
2. `docs/roadmap/faz-N.md`: üzerinde çalışılan fazın görevleri ve kabul ölçütleri
3. `docs/KOD_HARITASI.md`: hangi dosya ne işe yarar

Kod tabanını baştan taramak yerine bu üç dosyayı kullan. Ana plan: `docs/roadmap/PLAN.md`.

## Dört ilke

Ayrıntılı kurallar `.cursor/rules/` altındadır; ilgili işe başlamadan önce dosyasını oku.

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
