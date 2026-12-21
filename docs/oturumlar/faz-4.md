# Faz 4 Oturum Kaydı – Akış ve İlanlar

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5 |
| **Dal** | `faz-4-akis` |
| **Birleştirme isteği** | https://github.com/umaryemre/tedarikcim/pull/8 |

## Yapılanlar

- İlan açma formu (üretim talebi, toptan alım, stok ilanı): ortak alanlar, görünürlük, en fazla 5 görsel, üretim talebinde parça listesi.
- Düzenleme, kapatma ve yeniden açma; yalnızca ilan sahibi.
- Akış: tek kart düzeni, yeniden eskiye imleçli sayfalama, "İlanlarım" listesi, kart iskeleti, "Yeniden dene" düğmeli hata ekranı.
- İlan ayrıntısı; kapalı ve kaldırılmış ilan uyarısı; göremeyene "İlan bulunamadı".
- Yeni geçiş: `gonderi_gorselleri` tablosu (RLS açık, açık `grant`), özel görsel deposu, akış dizini, ilanı tek işlemde yazan iki işlev, veritabanında saatlik ilan sınırı.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 78 test geçti (10 dosya) |
| `npm run test:yetki` | 125 test geçti (7 dosya); 16'sı bu fazda eklendi |
| 1000 ilan | Oturumsuz ve doğrulanmamış 750, doğrulanmış ve sahibi 1000 ilanı birer kez gördü; yinelenen yok |
| Akış sorgusu | 20.000 ilanda derin sayfa dizinden okundu, veritabanında 0,4 ms |
| Tarayıcı, 360 px | Akış, ilan açma, boş form iletileri, düzenleme, kapatma, yeniden açma; yatay kaydırma yok |
| Tarayıcı, 1280 px | Akış ve toptancı stok ilanı |
| Yetkisiz erişim | Doğrulanmamış üretici kısıtlı ilanı akışta, bağlantıda ve ham yanıtta göremedi |
| Elle değiştirilen istek | Başkasının ilan kimliğiyle düzenleme ve role uymayan tür reddedildi |
| Görsel | 4000×3000 görsel 1600×1200'e indi, dosyadaki gizli bilgi silindi; görsel olmayan dosya reddedildi |
| GitHub Actions | `denetim` (1 dk 8 sn) ve `yetki` (1 dk 45 sn) işleri geçti |

## Bulunup düzeltilenler

- **Faz 2 kuralındaki açık:** yöneticinin kaldırdığı ilanı sahibi yeniden yayına alabiliyordu. RLS kuralı düzeltildi, testi eklendi.
- Kayıt iletisi ilan kapatıldıktan sonra da ekranda kalıyordu; artık bir kez görünür.
- Örnek alıcıların firması yoktu, talep kartlarında firma adı çıkmıyordu; örnek veriye doğrulanmamış 10 alıcı firması eklendi.

## Varsayımlar

- **İlan görselleri özel depodadır.** Var olan `urun-gorselleri` herkese açık olduğu için kısıtlı ilanın görseli bağlantıyla görülebilirdi. O depo Faz 5'teki stok kataloğuna kaldı.
- **Kapalı ilanı yalnızca sahibi ve yönetici görür** (Faz 2 kuralı ve testi böyle). "Kapalı" uyarısı onlara gösterilir.
- **"Doğrulanmış", firmanın durumudur;** role ayrıca bakılmaz (Faz 2'deki `dogrulanmis_mi()`).
- Hedef teslim tarihi var olan `son_tarih` sütununda tutulur ve isteğe bağlıdır. Eski ilanın geçmişte kalan tarihi düzenlemede aynen kalabilir.
- Şehir, tabloda zorunlu olduğu için forma eklendi; firmanın şehri önceden seçilidir.
- Bütçe sütunu faz dosyasında geçmediği için formda ve ayrıntıda yoktur.
- Firması olmayan alıcı da ilan açabilir; formda uyarılır, kartta "Firma bilgisi eklenmemiş" yazar.
- "İlanlarım" listesi faz dosyasında yoktu; kapalı ilan akışta görünmediği için yeniden açmanın yolu olarak eklendi.
- Girişten sonra yönetici dışındakiler akışa gider (Faz 3 kaydındaki öneri).

## Mevcut testte değişiklik

`src/lib/yetki/yollar.test.ts`: menüye "Akış" eklendiği ve girişten sonraki sayfa değiştiği için beklentiler güncellendi. Var olan yetki testlerine dokunulmadı.

## Kalanlar

- **Faz 6:** teklif verilmiş ilanda adet ya da parça değişikliği bugün serbesttir; kural o fazda kararlaştırılmalı. Teklif veren, kapanan ilanı da göremez; teklif ekranı bunu hesaba katmalı.
- **Faz 16:** `next/image` izinli adresi derleme anındaki `NEXT_PUBLIC_SUPABASE_URL` değerinden alır; bu değişken Vercel'de derlemeden önce tanımlı olmalı. Yeni geçiş canlı projeye de uygulanmalı.
- İmzalı görsel bağlantısı en fazla 1 saat geçerlidir: ilan kısıtlansa bile bağlantıyı önceden almış kişi bu süre içinde görseli açabilir.
- Tarayıcı atlanıp doğrudan sunucuya gönderilen görsel küçültülmez ve içindeki gizli bilgi silinmez; tür ve boyut sınırı yine uygulanır.
- Akış yüklenirken sayfa 200 koduyla başladığı için "İlan bulunamadı" ekranı da 200 döner (Next.js akışlı yanıtı); içerik sızmaz.

## Rapor

1. Üç türde ilan açma, düzenleme, kapatma ve yeniden açma; akış, "İlanlarım" ve ilan ayrıntısı bitti.
2. Görünürlük RLS'te uygulanıyor; görseller özel depoda ve imzalı bağlantıyla açılıyor.
3. Yeni geçiş: görsel tablosu ve deposu, akış dizini, iki kayıt işlevi, saatte 20 ilan sınırı.
4. Lint, typecheck ve build geçti; 78 birim ve 125 yetki testi geçti.
5. 1000 ilanda sayfalama dört kullanıcı türüyle denendi; yinelenen ya da sızan ilan yok.
6. Tarayıcıda 360 px ve 1280 px'te denendi; elle değiştirilen istekler reddedildi.
7. Faz 2'den kalan bir açık kapatıldı: kaldırılan ilanı sahibi yeniden yayınlayamaz.
8. GitHub Actions: `denetim` (1 dk 8 sn) ve `yetki` (1 dk 45 sn) işleri geçti
9. Birleştirmeden sonra ana klasörde `npm run db:sifirla` yeterli; yeni paket yok.
10. Yapılamayan yok. Teklif verilmiş ilanın düzenlenmesi Faz 6'da karara bağlanmalı.
