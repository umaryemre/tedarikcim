# Faz 2 Oturum Kaydı – Veri Modeli ve Yetki

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5 |
| **Dal** | `faz-2-veri-modeli` |
| **Birleştirme isteği** | https://github.com/umaryemre/tedarikcim/pull/6 |

## Yapılanlar

- Yedi geçiş: türler, kimlik, ilan, iş, iletişim, depolar, RLS denetimi. 22 tablo; hepsinde RLS açık, tablo başına açık `grant`, `anon` ve `authenticated` için yalnızca gereken komut ve sütunlar.
- Sütun düzeyi koruma: `dogrulandi`, puan ve sayaçlar, `anlasmalar.durum`, `kapora_kayitlari.onaylandi` istemciye yazılabilir değildir; rozeti yalnızca yönetici onayında tetikleyici verir. `yonetici` rolü arayüzden alınamaz.
- `security definer` işlevlerinin hepsinde `search_path` boş; gerekçeleri dosyada yazılı. Yetki işlevleri yalnızca `authenticated` ve `service_role` çalıştırabilir.
- Üç dosya deposu (`vergi-levhalari`, `dekontlar` özel; `urun-gorselleri` açık okuma), 5 MB ve tür sınırı.
- `supabase/seed.sql`: 50 üretici, 20 toptancı, 10 alıcı, 1 yönetici, 30 talep (18 üretim, 12 toptan alım), 60 teklif, 60 stok ürünü. Dört deneme hesabı; tekrar çalıştırılabilir.
- `src/lib/etiketler.ts` (Türkçe etiketler, kısıt adından Türkçe ileti), üretilen türler, `@supabase/supabase-js` 2.120.0.
- Yetki testleri `tests/yetki/` altında, gerçek yerel veritabanına karşı (`npm run test:yetki`). GitHub Actions'a ayrı bir `yetki` işi eklendi; yalnızca okuma yetkisi, veritabanı açılmazsa iş başarısız olur.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| Boş veritabanında `npm run db:sifirla` | Geçişler ve örnek veri hatasız yüklendi; `seed.sql` ikinci kez çalıştırıldı, hesap sayısı 81 kaldı |
| RLS'siz ya da kuralsız tablo | 0 (`rls_eksik_tablolar()`) |
| `npm run test:yetki` | 98 test geçti (5 dosya) |
| Testlerin yakaladığı | Sütun yetkisi, rol güncelleme yetkisi ve mesaj RLS'si kasıtlı açılınca 6 test başarısız oldu; veritabanı sıfırlanınca 98 test geçti |
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 9 test geçti |
| Akış sorgusu (yayındaki ilanlar, RLS açık, 20 satır) | 0,9 ms yürütme (hedef 200 ms altı) |
| Giriş | `demo.alici` ile parolayla oturum açıldı (yerel Auth) |
| GitHub Actions | `denetim` (42 sn) ve `yetki` (1 dk 29 sn) işleri geçti |

## Varsayımlar

- **Teklif kabulü ve anlaşma geçişleri sunucu işlevidir.** Teklifin kabul/ret kararı, anlaşma açma ve durum geçişleri, kapora onayı, sohbet açma ve bildirim yazma için kullanıcıya doğrudan yazma yetkisi verilmedi; Faz 6-8 bunları `service_role` ile yapar ve yetkiyi işlev içinde denetler.
- **Stok ilanı ile stok kataloğu ayrıdır.** `gonderiler` içinde `stok_ilani` türü vardır (akışta görünür); fiyat kademeleri `stok_urunleri` altındadır. İlk 10 toptancının birer stok ilanı örnek veride var.
- **Vergi numarası `firmalar` içinde değil, `dogrulama_basvurulari` içindedir**; firma kartı herkese açık olduğu için vergi bilgisi başvuru sahibi ve yöneticiye kalır.
- **Doğrulanma firmanın durumudur.** `dogrulanmis_mi()` oturumdaki kullanıcının firmasına bakar; görünürlüğü `dogrulanmis` olan ilanı yalnızca doğrulanmış firma sahibi, ilan sahibi ve yönetici görür.
- **`anlasma_olaylari` zincirleme silinir, doğrudan silinmez.** Test hesaplarının temizlenebilmesi için üst anlaşmanın silinmesi izinlidir; anlaşmayı yalnızca `service_role` silebilir. Hesap silme, içinde anlaşma olan kullanıcıda bilerek engellenir (`restrict`).
- `islem_kaydi.yapan_id` ve `anlasma_olaylari.yapan_id` yabancı anahtar taşımaz; hesap silinse de kayıt bozulmaz.
- Deneme hesaplarının ortak parolası `seed.sql` başında yazılıdır; yalnızca yerelde çalışır, canlıya yüklenmez.

## Sonraki fazları etkileyen kararlar

- Yeni tablo geçişinde RLS ve tablo başına `grant` yazılır; `rls_eksik_tablolar()` testi bunu denetler, sonuç boş kalmalıdır.
- İstemciye sütun yetkisi yalnızca gereken alanlara verilir; yeni sütun eklenince otomatik yazılabilir hale gelmez.
- Veritabanı değişince `npm run db:tipler` çalıştırılır.
- Yetki testi için yeni hesap `hesapAc()` ile açılır; anlaşma kuran testler `anlasmaKur()` kullanır (temizliği otomatiktir).
- API tek istekte 100 satır döndürür; listeler imleç tabanlı sayfalanmalıdır.

## Kalanlar

- **Örnek görseller yok.** `urun-gorselleri` deposu hazır ama örnek veride görsel yüklenmedi; "aynı en-boy oranı" maddesi görsel eklenince (Faz 4-5) uygulanacak. Kural: 4:3, uzun kenar en fazla 1600 px.
- Dosya içeriği (sihirli bayt) denetimi depo kuralında değil, yükleme işlemindedir (Faz 3).
- Canlı Supabase projesine bağlanılmadı; geçişler yalnızca yerelde çalıştırıldı.
