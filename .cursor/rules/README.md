# Kural Dosyaları

Bu klasör projenin dört ilkesini ayrıntılı ve denetlenebilir kurallar halinde tutar (formun C-d maddesi). Kod yazan her kişi ve yapay zekâ oturumu bu kurallara uyar.

| Dosya | İlke |
|---|---|
| `guvenlik.mdc` | Güvenlik: RLS, sunucuda yetki kontrolü, Zod doğrulaması, gizli anahtarlar, dosya yükleme, hız sınırı, AI girdileri, işlem kaydı |
| `performans.mdc` | Performans ve hız: sayfalama, dizinler, sunucu bileşenleri, AI yanıtlarının akışı, görsel küçültme |
| `kullanici-deneyimi.mdc` | Kullanıcı deneyimi: boş, yükleniyor ve hata halleri, sipariş adım çubuğu, Türkçe alan hataları, telefon genişliği |
| `tasarim.mdc` | Ön yüz tasarım kalitesi: tek palet, tek yazı tipi, shadcn bileşenleri, tutarlı boşluk, erişilebilirlik |

Dosyalar Faz 0'da yazılır. İlkelerin özeti [docs/PLAN.md](../../docs/PLAN.md) dosyasının 4. bölümündedir; kök dizindeki `CLAUDE.md` bu dosyalara yönlendirir.
