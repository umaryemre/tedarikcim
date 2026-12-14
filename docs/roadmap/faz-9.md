# Faz 9 – Puanlama ve İtiraz

**Dal:** `faz-9-puan-itiraz` · **Model / efor:** Opus / medium, sonunda Opus / high inceleme · **Önkoşul:** Faz 8

**Önce oku (yalnızca bunlar):** `docs/KOD_HARITASI.md` · `docs/SOZLESME.md` → Tablolar, Anlaşma durumları, Sayfa haritası, Ortak davranış · `.cursor/rules/` → `guvenlik.mdc`, `kullanici-deneyimi.mdc`, `tasarim.mdc`

## Amaç

Tamamlanan işlerin karşılıklı puanlanmasını ve anlaşmazlıkların kayıtlara dayanarak çözülmesini sağlamak.

## Yapılacaklar

### Puanlama
- [ ] Yalnızca tamamlanmış anlaşmada, taraf başına bir kez puan verme
- [ ] Üretici/toptancı için: kalite, zamanında teslim, iletişim (1–5)
- [ ] Alıcı için: ödeme, iletişim (1–5)
- [ ] İsteğe bağlı kısa yorum
- [ ] İki taraf da puanlayana ya da 14 gün dolana kadar puanların gizli kalması (misilleme önlemi)
- [ ] Profilde ortalamalar, puan sayısı ve tamamlanan iş sayısı (hesap birim testli)

### İtiraz
- [ ] Anlaşmadan itiraz açma: neden, açıklama, ek dosya
- [ ] İtiraz açıkken sipariş adımlarının durması
- [ ] Karşı tarafın yanıt vermesi
- [ ] Yöneticinin yazışma, sipariş geçmişi ve dekontu tek ekranda görmesi
- [ ] Gerekçeli karar: sürdür, iptal et, tamamlandı say; kararın iki tarafa bildirilmesi

### Test ve belge
- [ ] Puanlama ve itiraz kuralları için birim testleri
- [ ] `docs/SOZLESME.md` ve `docs/KOD_HARITASI.md` güncellemesi, `docs/oturumlar/faz-9.md`
- [ ] GitHub: düzenli commit'ler, dalın gönderilmesi, `main`'e birleştirme isteği

## Dokunulacak alanlar

`src/app/(uygulama)/anlasmalar/[id]/`, `src/app/(uygulama)/firma/`, `src/app/yonetim/itirazlar/`, `src/components/puan/`, `src/lib/puan/`, `src/lib/itiraz/`, `supabase/migrations/`

## Kabul ölçütleri

- [ ] İtiraz açılır, sipariş durur, yönetici gerekçeli karar verir, iki taraf da kararı görür
- [ ] Tamamlanmamış ya da tarafı olunmayan anlaşmaya puan verilemez; ikinci puan reddedilir
- [ ] Verilen puan firma profilindeki ortalamaya yansır
- [ ] Lint, test ve build yerelde hatasız geçer

## Kapsam dışı

Yönetici panelinin kalanı (Faz 10), yapay zekâ ile itiraz kararı, para iadesi, puana itiraz süreci.

## Dört ilke

**Güvenlik**
- [ ] Yönetici yazışmaları yalnızca itiraz açılmış anlaşmada okur; bu erişim de kayda geçer
- [ ] Puanı yalnızca anlaşmanın tarafı verebilir; kural veritabanında da uygulanır
- [ ] İtiraz ekleri özel depodadır, tür ve boyut sınırı vardır

**Performans ve hız**
- [ ] Puan ortalaması ve iş sayısı profilde saklanır, her görüntülemede yeniden hesaplanmaz
- [ ] Firma profilindeki yorumlar sayfalıdır

**Kullanıcı deneyimi**
- [ ] İtiraz açmadan önce siparişin duracağı açıkça yazılır
- [ ] Henüz puanı olmayan firmada sıfır yerine "henüz puan yok" görünür

**Ön yüz tasarım kalitesi**
- [ ] Yıldızlı puan klavyeyle verilebilir ve sayı olarak da yazılır
- [ ] İtirazdaki sipariş, adım çubuğunda açıkça işaretlenir
