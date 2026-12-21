# Faz 8 – Mesajlaşma ve Bildirim

**Dal:** `faz-8-mesajlasma` · **Model / efor:** Opus / high · **Önkoşul:** Faz 7

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `performans.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Tarafların teklif ve anlaşma üzerinden sistem içinde anlık yazışmasını, önemli gelişmelerden bildirimle haberdar olmasını sağlamak.

## Yapılacaklar

### Sohbet
- [x] Teklif ve anlaşma bazlı sohbet, anlık ileti (Supabase Realtime)
- [x] Anlaşma öncesi mesajlarda telefon ve IBAN maskeleme (saf işlev, birim testli)

### Bildirim
- [x] Bildirimler: yeni teklif, kabul/ret, durum değişikliği, yeni mesaj
- [x] Okunmamış sayacı, tümünü okundu yapma

### Test ve belge
- [x] Maskeleme birim testleri ve iki hesapla yazışma denemesi
- [x] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-8.md`
- [x] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/lib/mesaj/`, `src/lib/bildirim/`, `src/app/(uygulama)/mesajlar/`, `src/app/(uygulama)/bildirimler/`, `src/components/mesaj/`, `supabase/migrations/`

## Kabul ölçütleri

- [x] Maskeleme boşluk, tire, nokta ve `+90` ile yazılmış numaraları yakalar; adet ve fiyatları bozmaz
- [x] İki tarayıcıda mesaj, sayfa yenilenmeden görünür
- [x] Sohbetin tarafı olmayan kullanıcı mesajları ne okuyabilir ne de canlı dinleyebilir
- [x] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

E-posta/SMS bildirimi, sesli ve görüntülü görüşme, grup sohbeti.

## Dört ilke

**Güvenlik**
- [x] Maskeleme sunucuda, kayıttan önce yapılır; ham numara karşı tarafa hiç gitmez
- [x] Mesaj göndermede hız sınırı; Realtime kanalları da yetki kontrolünden geçer

**Performans ve hız**
- [x] Mesajlar sondan başa sayfalanır; sohbet açılışında en fazla 50 mesaj
- [x] Yalnızca açık sohbetin kanalı dinlenir, sayfadan çıkınca bırakılır

**Kullanıcı deneyimi**
- [x] Gönderilemeyen mesaj kaybolmaz, "yeniden gönder" sunulur
- [x] Maskelenen mesajda nedeni kısa bir notla açıklanır
- [x] Bildirime basınca ilgili kayıt açılır

**Ön yüz tasarım kalitesi**
- [x] Kendi mesajı ve karşı tarafın mesajı hizası ve rengiyle ayrışır, gönderen adı da yazılır
- [x] Telefonda klavye açıkken yazma alanı görünür kalır
