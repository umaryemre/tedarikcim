# Kod Haritası

Depoda **bugün bulunan** dosyaların kısa haritası. Her faz sonunda güncellenir. Hedef yapı için [SOZLESME.md](SOZLESME.md) dosyasına bakın.

**Son güncelleme:** Tasarım yenilemesi ve ilan fotoğrafları (Faz 16 sonrası). Kimlik, profil, doğrulama, akış, arama, ilan, stok kataloğu, teklif, sipariş, mesajlaşma, bildirim, puan, itiraz ve yönetici ekranları, yapay zekâ destekli talep düzenleme, parça ayırma, benzerlik araması ve eşleştirme hazır. Temel akışlar uçtan uca testlerle denenir. Yayına hazırlık: ortam denetimi, üst veriler, yasal ve hata sayfaları, yayın planı. Canlıya geçiş: tek adres yönlendirmesi, örnek veri şeridi, canlı örnek veri üreteci, canlı denetim ve duman testleri, teslim belgeleri.

## Uygulama

| Dosya | Görev |
|---|---|
| `src/app/layout.tsx` | Kök düzen: yazı tipi, koyu üst menü, alt alan (yasal bağlantılar), sayfa genişliği; site başlığı, açıklaması ve paylaşım üst verileri |
| `src/app/page.tsx` | Tanıtım sayfası: giriş, en yeni üç ilan (akıştan), üç adım, roller |
| `src/app/error.tsx` | Beklenmeyen hata ekranı, "Yeniden dene" ve "Ana sayfaya dön" |
| `src/app/global-error.tsx` | Kök düzen çökerse kendi `<html>`'iyle aynı ekran; her sayfaya yüklendiği için yalnızca `button-variants` kullanır |
| `src/app/not-found.tsx` | 404 ekranı |
| `src/app/hata-sayfalari.test.tsx` | Hata sayfalarının teknik ayrıntı göstermediği ve ana sayfa yolu sunduğu |
| `src/app/(yasal)/` | `kullanim-kosullari`, `kvkk`: derlemede hazırlanan yasal metinler; `gorsel-kaynaklari`: fotoğraf atıfları |
| `src/app/robots.ts`, `sitemap.ts` | `robots.txt` ve site haritası; listeler `lib/site.ts` içinde |
| `src/app/opengraph-image.tsx`, `icon.svg`, `apple-icon.tsx` | Paylaşım görseli (1200×630) ve simgeler; derlemede üretilir |
| `src/instrumentation.ts` | Sunucu açılışında ortam değişkenlerini denetler, eksikleri adıyla günlüğe yazar |
| `src/app/globals.css` | Tailwind girişi; palet (petrol, safran, nötrler, anlam renkleri), köşe ve yazı tipi değişkenleri (yalnızca açık tema); `koyu-zemin`, `tam-en` sınıfları |
| `src/app/favicon.ico` | Site simgesi |
| `src/components/ui/` | shadcn bileşenleri: `button` (görünümü `button-variants.ts`), `card`, `skeleton`, `input`, `textarea`, `label`, `alert-dialog` |
| `src/instrumentation-client.ts` | Tarayıcıda ilk çalışan kod: Zod'un `eval` denemesini kapatır (CSP) |
| `src/proxy.ts` | www ve http isteğini tek adrese yönlendirir; oturum çerezini yeniler, oturumsuzu girişe gönderir (sunucu işlemi isteğini yönlendirmez); `proxy.test.ts` |
| `src/app/(kimlik)/` | `giris`, `kayit`, `parola-sifirla`, `parola-sifirla/yeni`, `onay` |
| `src/app/(uygulama)/profil/` | Kişisel bilgiler, hesap türü, firma |
| `src/app/(uygulama)/dogrulama/` | Başvuru ve durumu; `levha/[id]/route.ts` imzalı bağlantıyla dosyayı açar; örnek veride `public/ornek-vergi-levhasi.pdf` |
| `src/app/(uygulama)/akis/` | Akış, arama ve filtre; "İlanlarım" (`?liste=benim`), "Size uygun" (`?liste=uygun`), imleçli sayfalama, hata ekranı |
| `src/app/(uygulama)/uretici-bul/` | "Bunu üreten ya da benzerini satan var mı?" araması (`?ara=`), hata ekranı |
| `src/app/(uygulama)/gonderi/` | `yeni` ilan açma, `[id]` ayrıntı, `[id]/duzenle`; yetkisize "İlan bulunamadı" |
| `src/app/(uygulama)/gonderi/[id]/teklifler/` | Talep sahibinin karşılaştırma ekranı (`?sirala=sure`, `fiyat`), kabul ve ret; `yeni` teklif formu |
| `src/app/(uygulama)/tekliflerim/` | Verilen teklifler (imleçli), bildirimden tek teklif (`?teklif=<id>`), `[id]/duzenle` |
| `src/app/(uygulama)/anlasmalar/` | "Anlaşmalarım" (bekleyenler önde, imleçli), `[id]` sipariş ekranı; `[id]/dekont/[kayit]/route.ts` imzalı bağlantıyla dekontu, `[id]/itiraz-eki/[kayit]/route.ts` itiraz ekini açar |
| `src/app/(uygulama)/firma/[id]/` | Herkese açık firma sayfası: ortalamalar, tamamlanan iş, puanlar ve yorumlar (imleçli), iletişim düğmeleri, ürünleri; `teklif-iste/` açık talep seçimi |
| `src/app/(uygulama)/mesajlar/` | Sohbet listesi (imleçli), `[id]` canlı sohbet; taraf olmayana "Sohbet bulunamadı" |
| `src/app/(uygulama)/bildirimler/` | Bildirim listesi (imleçli), tümünü okundu yapma |
| `src/app/(uygulama)/stok/` | Katalog, "Ürünlerim" (`?liste=benim`), tek toptancı (`?firma=<id>`); `yeni`, `[id]` ayrıntı, `[id]/duzenle` |
| `src/app/yonetim/` | `layout` (yönetim menüsü), `page` (bekleyen işlerin özeti), `error`; `erisim.test.tsx` her sayfanın ve işlemin yönetici olmayana kapalı olduğunu denetler |
| `src/app/yonetim/dogrulamalar/` | Başvuru listesi; `[id]` bilgiler, levha ve karar |
| `src/app/yonetim/ilanlar/` | İlan şikâyetleri (`?liste=incelenen`, imleçli); `[id]` ilanın şikâyetleri ve karar |
| `src/app/yonetim/kullanicilar/` | Kullanıcı arama (`?ara=`, `?askida=1`, imleçli); `[id]` hesap askısı ve geçmişi |
| `src/app/yonetim/islem-kaydi/` | İşlem kaydı: kişi, işlem, tarih filtresi (imleçli) |
| `src/app/yonetim/itirazlar/` | İtiraz listesi (`?liste=kararli`, imleçli); `[id]` itirazın dosyası: açıklama, yanıt, adımlar, dekont, yazışma, karar |
| `src/app/api/ai/` | `talep/route.ts`, `parca/route.ts`: öneri uçları; gövdeleri `lib/ai/oneri.ts` içindedir |
| `src/components/ortak/` | `BosDurum`, `HataDurumu`, `Yukleniyor`; `SayfaBasligi`, `Bolum`, `Bilgi`; `Sekme`, `Sayfalar` (`liste-gezinme`); `ListeKarti` (ilan, ürün ve firma kartının ortak gövdesi, `IZGARA`, `KartAltligi`, `KartIskeleti`); `marka` (site işareti); `SonucIletisi`; `ust-menu` (`HesapMenusu`, `UstMenu`; iki sabit satır), `MenuBaglantisi`; `Rozet` (ortak gövde), `DogrulanmisRozeti`, `BasvuruDurumuRozeti`; `FirmaBaglantisi`, `YalnizcaYonetici`; `AskiUyarisi` (askıdaki hesabın her sayfasında gerekçe); `OrnekVeriUyarisi` (tanıtım sürümünde her sayfanın üstündeki şerit) |
| `src/components/ortak/islem-formu.tsx`, `alan.tsx` | Bütün formların kalıbı: gönderim, hata, odak, isteğe bağlı onay penceresi (`onay`), koparsa bağlantı iletisi; etiket, alan, yardım metni |
| `src/components/{kimlik,profil,dogrulama}/` | Modül formları (istemci bileşenleri) |
| `src/components/gonderi/` | `gonderi-karti` (kart, liste, iskelet), `gonderi-formu`, `parca-listesi`, `gorsel-alani`, `rozetler`, `durum-dugmesi`; `filtre-cubugu` (istemci), `etkin-filtreler` |
| `src/components/stok/` | `urun-karti`, `urun-formu`, `kademe-listesi`, `fiyat-tablosu`, `fiyat-hesaplayici` (istemci), `rozetler`, `urun-durumu-dugmesi` |
| `src/components/ai/` | `oneri-kutusu` (istek, iptal, akan satırlar, kota), `talep-onerisi`, `parca-onerisi`, `use-oneri` (akışı okuyan kanca), `form-alani` (ilan formunun alanlarını okuma ve yazma), `arama-dugmesi`: istemci. `oneri-rozeti` (etiket ve neden), `firma-onerileri` (firma kartları), `talep-onerileri` (ilan sahibine parça başına firmalar): sunucu |
| `src/components/teklif/` | `teklif-formu` (canlı toplam), `karsilastirma-tablosu` (tablo ve kartlar), `karar-dugmeleri`, `geri-cek-dugmesi` (istemci), `verilen-teklif-karti`, `teklif-bolumu` (ilan ayrıntısında), `teklif-degerleri`, `rozetler` |
| `src/components/anlasma/` | `adim-cubugu` (tek adım çubuğu), `gecis-dugmesi` (onay pencereli adım), `kapora-formu` (istemci), `kapora-bolumu`, `kosullar`, `zaman-cizelgesi`, `anlasma-karti`, `rozetler` |
| `src/components/puan/` | `yildiz-secimi` (klavyeyle puan), `puan-formu` (istemci), `puan-bolumu` (sipariş ekranında), `puan-kaydi`, `puan-degeri` |
| `src/components/itiraz/` | `itiraz-formu`, `yanit-formu`, `karar-formu` (istemci), `itiraz-kaydi` (tarafların ve yöneticinin gördüğü ortak görünüm), `itiraz-bolumu`, `ek-alani`, `rozetler` |
| `src/components/yonetim/` | `yonetim-tablosu` (bütün yönetim listelerinin tablosu, gezinmesi), `yonetim-menusu`, `kayit-tablosu`, `ilan-karar-formu`, `urun-kaldirma-formu` (ürün sayfasında), `aski-formu` (istemci), rozetler |
| `src/components/sikayet/` | `sikayet-formu` (istemci), `sikayet-bolumu` (ilan ayrıntısının altında) |
| `src/components/mesaj/` | `sohbet` (istemci: canlı kanal, gönderim, eskileri yükleme), `mesaj-balonu`, `yazma-alani`, `sohbet-dugmesi` ("Mesaj yaz"), `sohbet-satiri` |
| `src/components/firma/` | `firma-iletisim` ("Teklif iste", "Mesaj gönder"), `firma-dugmeleri` (istemci formları), `firma-urunleri` (firmanın satıştaki ürünleri) |
| `src/components/bildirim/` | `bildirim-zili` (menüdeki canlı sayaç), `bildirim-satiri`, `tumunu-okundu-dugmesi` |
| `src/lib/supabase/` | `sunucu.ts` (RLS altında), `yonetim.ts` (RLS'yi aşar, yalnızca sunucu), `tarayici.ts`, `ortam.ts` |
| `src/lib/yetki/` | `oturum.ts` (oturum, rol, askı; yazan işlemler için `islemOturumu`), `yollar.ts` (menü, korunan yollar, güvenli yönlendirme), `hiz-siniri.ts` (sayaç, bağlantı adresi), `bekleme.ts` (kalan süre iletisi, saf), `guvenlik-basliklari.ts` (CSP ve diğer başlıklar, saf), `kanonik.ts` (www ve http → tek adres, saf) |
| `src/lib/form/` | `sonuc.ts` (`Sonuc` türü, Zod hatasını alan iletisine çevirme, güvenli günlük), `dosya.ts` (özel depoya belge yükleme ve silme), `belge-yaniti.ts` (imzalı bağlantıya yönlendirme) |
| `src/lib/kimlik/`, `src/lib/profil/` | Şemalar ve sunucu işlemleri; `profil/iller.ts` 81 il |
| `src/lib/dogrulama/` | `kurallar.ts` (vergi no, dosya türü, imleç), şema, sorgular, işlemler |
| `src/lib/gonderi/` | `akis.ts` (sayfalı akış ve arama sorgusu), `filtre.ts` (filtre ↔ adres), `sorgular.ts`, `islemler.ts`, `sema.ts`, `kurallar.ts`, `gorseller.ts` (yükleme, imzalı adres), `gorsel-kucult.ts` (tarayıcıda) |
| `src/lib/stok/` | `kurallar.ts` (kademe ve geçerli fiyat, saf), `katalog.ts` (sayfalı sorgu), `sorgular.ts`, `sema.ts`, `islemler.ts` |
| `src/lib/teklif/` | `kurallar.ts` (toplam maliyet, teklif verme ve kabul kuralları, sıralama; saf), `liste.ts` (verilen teklifler ve karşılaştırma sorgusu), `sorgular.ts`, `sema.ts`, `islemler.ts` |
| `src/lib/anlasma/` | `kurallar.ts` (geçiş tablosu, yapılabilir eylemler, adımlar; saf), `metin.ts` (durum cümlesi, eylem ve olay metinleri), `liste.ts` (sayfalı liste ve tek sorguluk ayrıntı), `sorgular.ts`, `sema.ts`, `islemler.ts` |
| `src/lib/mesaj/` | `maskeleme.ts` (telefon ve IBAN gizleme, saf; örnekleri `maskeleme.ornekler.ts`), `kurallar.ts` (mesajları birleştirme, saf), `giden.ts` (gönderilmeyen mesajı sekmede saklama), `liste.ts` (sayfalı sorgular), `sorgular.ts`, `sema.ts`, `islemler.ts` |
| `src/lib/firma/` | Firmaya ulaşma: `islemler.ts` (doğrudan sohbet, teklif isteme), `sorgular.ts`, `kurallar.ts` (saf), `sema.ts` |
| `src/lib/bildirim/` | `metin.ts` (tür → metin), `liste.ts` (sayfalı liste, okunmamış sayısı), `sorgular.ts`, `sema.ts`, `islemler.ts` |
| `src/lib/puan/` | `kurallar.ts` (ölçütler, ortalama, puan durumu; saf), `liste.ts` (sayfalı puanlar), `sorgular.ts`, `sema.ts`, `islemler.ts` |
| `src/lib/itiraz/` | `kurallar.ts` (yanıt ve karar kuralları, saf), `liste.ts` (yönetici listesi, yazışma), `sorgular.ts`, `sema.ts`, `islemler.ts` |
| `src/lib/yonetim/` | `liste.ts` (özet, şikâyet ve kullanıcı sorguları), `sorgular.ts`, `sema.ts`, `islemler.ts` (ilan kararı, ürün kaldırma, hesap askısı) |
| `src/lib/islem-kaydi/` | `metin.ts` (işlem adları, ilgili kaydın bağlantısı), `filtre.ts` (filtre ↔ adres), `liste.ts`, `sorgular.ts` |
| `src/lib/sikayet/` | `sema.ts`, `sorgular.ts`, `islemler.ts` |
| `src/lib/ai/` | `oneri.ts` (uçların ortak gövdesi, şema denetimi ve yeniden isteme), `gorevler.ts` (iki işin talimatı, çıktı şeması ve denetimi), `metin.ts` (kişisel veri gizleme, veri alanı, dayanak denetimi, yarım JSON; saf), `forma.ts` (önerinin forma yazılışı, saf), `sema.ts` (istek, sonuç, akış olayları), `saglayici.ts` (tür), `venice.ts` (OpenAI uyumlu uç, şemanın sadeleştirilmesi), `sahte.ts` (anahtarsız deneme), `ayarlar.ts` (ortam değişkenleri), `kullanim.ts` (kota ve kullanım kaydı). Eşleştirme: `eslestirme.ts` (firma arama, talep önerileri, uygun talepler), `vektor.ts` (servis, süre sınırı, yedek davranış), `vektor-modeli.ts` (Venice vektör isteği, kişisel veriyi gizleme, bekleyen kayıtlar; betikler de kullanır), `oneri-nedeni.ts`, `firma-arama.ts` (şema, adres) |
| `src/lib/ortam/denetim.ts` | Ortam değişkenlerinin tek listesi ve denetimi (eksik, yanlış biçim, yer değiştirmiş anahtar; saf) |
| `src/lib/yazi-tipi.ts` | Sitenin tek yazı tipi (Archivo) |
| `src/gorseller/` | Ana sayfanın fotoğrafları ve bütün fotoğrafların atıfları (`kaynaklar.json`) |
| `src/lib/site.ts` | Site adı, açıklaması, herkese açık adresi (`siteAdresi`), iletişim adresi, örnek veri şeridi (`ornekVeriUyarisiAcik`); site haritası ve robots listeleri |
| `src/lib/yayin/canli-betikleri.test.ts` | Canlı betiklerinin birim testleri: örnek veri üreteci, HTTP duman testi (taklit sunucu), bağlantı denetimi |
| `src/components/yasal/yasal-metin.tsx` | Yasal sayfaların ortak gövdesi (içindekiler, bölümler), `IletisimAdresi` |
| `src/lib/bicim.ts` | Türkçe tarih, saat, sayı, puan ve para biçimi |
| `src/lib/etiketler.ts` | Durum ve türlerin Türkçe etiketleri, kısıt adı → Türkçe ileti (`kisitIletisi`) |
| `src/lib/supabase/veritabani.ts` | Veritabanı türleri; `npm run db:tipler` üretir, elle düzenlenmez |

## Veritabanı ve testler

| Dosya | Görev |
|---|---|
| `supabase/migrations/…_turler.sql` | Numaralandırılmış türler, `guncellenme_ayarla` ve `degistirilemez` tetikleyici işlevleri |
| `supabase/migrations/…_kimlik.sql` | `profiller`, `kullanici_rolleri`, `firmalar`, `dogrulama_basvurulari`, `islem_kaydi`; yetki işlevleri ve tetikleyiciler |
| `supabase/migrations/…_ilan.sql` | `kategoriler`, `gonderiler`, `gonderi_parcalari`, `stok_urunleri`, `fiyat_kademeleri` |
| `supabase/migrations/…_is.sql` | `teklifler`, `anlasmalar`, `anlasma_olaylari`, `kapora_kayitlari` |
| `supabase/migrations/…_iletisim.sql` | `sohbetler`, `mesajlar`, `bildirimler`, `puanlar`, `itirazlar` |
| `supabase/migrations/…_depolar.sql` | `vergi-levhalari`, `dekontlar`, `urun-gorselleri` ve depo kuralları |
| `supabase/migrations/…_rls_denetimi.sql` | `rls_eksik_tablolar()` denetim işlevi |
| `supabase/migrations/…_kimlik_akisi.sql` | Çoklu rol kaydı, `hiz_sinirlari`, `vergi_no_gecerli()`, başvuru kuralı, firma adı koruması |
| `supabase/migrations/…_akis.sql` | `gonderi_gorselleri`, `gonderi-gorselleri` deposu, akış dizini, `gonderi_ac()`, `gonderi_duzenle()`, `firma()` ilişkisi, saatlik ilan sınırı |
| `supabase/migrations/…_arama_stok.sql` | Türkçe arama işlevleri ve metin dizini, `gonderi_ara()`, filtre ve katalog dizinleri, fiyat kademesi kuralı, `stok_urunu_kaydet()` |
| `supabase/migrations/…_teklif.sql` | Parça teklifi, geçerlilik, numune ücreti ve ret nedeni sütunları; teklif verme kuralı, `teklif_kabul()`, `teklif_reddet()`, `anlasilan_kapsamlar()`, teklifli ilanın korunması |
| `supabase/migrations/…_siparis.sql` | Anlaşma anının kopyası, `kapora_tutari_kurus`, `sira_kimde`; `anlasma_gecisleri()` tablosu, `anlasma_ilerlet()`, `kapora_gonder()`; dekont okuma kuralı |
| `supabase/migrations/…_mesaj_bildirim.sql` | `iletisim_maskele()`, `sohbet_ac()`, mesaj sınırı, sohbetin anlaşmaya bağlanması, bildirim tetikleyicileri, Realtime yayını |
| `supabase/migrations/…_puan_itiraz.sql` | Puan ölçütleri, gizlilik ve açılma (`pg_cron`), firma ortalamaları; itiraz nedeni, ekleri, yanıtı, `itiraz_karar_ver()`; yöneticinin kayda geçen yazışma erişimi; `itiraz-ekleri` deposu |
| `supabase/migrations/…_yonetici.sql` | `ilan_sikayetleri`; gerekçeli işlem kaydı, `ilan_kaldir()`, `sikayetleri_yersiz_bul()`, `hesap_askisi()`, askı engeli tetikleyicileri, `yonetim_ozeti()`, `kullanici_ara()`, `islem_kaydi_ara()` |
| `supabase/migrations/…_ai_kullanimi.sql` | `ai_kullanimi`; `ai_hakki_al()` (kotayı aşmadan hak ayırır), `ai_kullanilan_hak()` |
| `supabase/migrations/…_eslestirme.sql` | pgvector, `arama_kayitlari` ve tetikleyicileri, HNSW dizinleri; `firma_ara()`, `talep_onerileri()`, `uygun_talepler()`, `kayit_onerilebilir()`, `eslesme_esigi()` |
| `supabase/migrations/…_denetim.sql` | `hiz_siniri_bekle()`, `yazma_siniri()` tetikleyicileri; uzunluk ve satır sayısı sınırları, dekont denetimi, teklifli talebin korunması, `teklifler.kapora_orani`, `urun_kaldir()`, depo kuralları, saklanan sözcük vektörü |
| `supabase/migrations/…_firmaya_ulasma.sql` | `teklif_istekleri`, `teklif_iste()`, `firma_sohbeti_ac()`, `firma_talep_turleri()`, yanıtsız mesaj sınırı |
| `supabase/sablonlar/` | Kayıt onayı ve parola sıfırlama e-postaları |
| `supabase/seed.sql` | Örnek veri ve deneme hesapları (tekrar çalıştırılabilir, yalnızca yerel) |
| `tests/yetki/` | Gerçek yerel veritabanına karşı yetki testleri; `yardimci.ts` hesap ve istemci kurar |
| `tests/yetki/rol-matrisi.test.ts`, `denetim.test.ts` | Bütün tablolar × roller; Faz 13'te kapatılan açıklar |
| `tests/olcum/sorgular.test.ts` | Büyük veride uygulamanın sorgu süreleri; sınır 200 ms |
| `tests/degerlendirme/ornek-talepler.json` | Aramanın değerlendirme kümesi: talep ve beklenen firma |
| `vitest.yetki.config.mts`, `scripts/yetki-testi.mjs` | Yetki testi ayarı ve betiği |
| `e2e/duzenek.ts`, `e2e/yardimci.ts` | Uçtan uca testlerin ortak düzeneği (örnek hesap açma ve silme, oturum, konsol denetimi) ve yardımcıları (Mailpit'ten e-posta, veri kurma, adım düğmesi) |
| `e2e/kayit-dogrulama`, `teklif-kabul`, `siparis`, `itiraz` (`.spec.ts`) | Dört temel akış |
| `e2e/yetkisiz-erisim`, `uc-durumlar`, `klavye`, `ekranlar` (`.spec.ts`) | Yetkisiz erişim; çift basma, iki sekme, kopan bağlantı, çevrimdışı, yavaş bağlantı, oturum, aşırı girdiler, dış servisler; klavye; üç genişlikte ekran ve axe denetimi |
| `playwright.config.ts`, `scripts/e2e.mjs` | Uçtan uca test ayarı (3100 portu, üretim derlemesi) ve betiği (adresleri `supabase status` çıktısından okur) |
| `vitest.olcum.config.mts`, `scripts/buyuk-veri.sql` | Sorgu ölçümünün ayarı ve 10.000 ilanlık verisi (yalnızca yerel) |
| `scripts/lighthouse-olc.mjs` | Dört ekranın Lighthouse ölçümü; Lighthouse ayrıca kurulur (dosyanın başında yazar) |
| `scripts/gizli-tara.mjs` | Depoda ve git geçmişinde gizli anahtar arar (`npm run guvenlik:gizli`; CI'da da çalışır) |
| `scripts/yerel-supabase.mjs` | Betiklerin ortak işlevi: adresleri `supabase status` çıktısından okur |
| `scripts/venice-vektor.mjs` | Vektör betiklerinin ortak parçası: `@/` kısayolu ve `.env.local`'dan Venice anahtarı |
| `scripts/vektorleri-hesapla.mjs`, `scripts/oneri-degerlendir.mjs` | Bekleyen vektörleri hesaplar; aramayı değerlendirme kümesiyle ölçer |
| `scripts/canli-ornek-veri.mjs` | `seed.sql`'den canlı örnek veri üretir (`.canli/ornek-veri.sql`): deneme yöneticisi yok, parola psql değişkeninden, firma adları "(Örnek)" |
| `scripts/ornek-gorsel-yukle.mjs`, `supabase/ornek-gorseller/` | Örnek ilan ve ürünlerin fotoğrafları, hangi başlığa ait oldukları (`liste.json`) ve yükleyen betik (`--yerel`, `--canli`); `src/lib/yayin/ornek-gorsel.test.ts` |
| `scripts/canli-denetim.sql` | Canlı veritabanının salt okunur denetimi (11 satır: RLS, geçişler, eklentiler, `pg_cron`, yönetici, parola, örnek firmalar, depolar) |
| `scripts/canli-duman.mjs` | Canlı adresin HTTP duman testi: https, www/http yönlendirmesi, başlıklar, açık sayfalar, robots, site haritası, paylaşım görseli, yazı tipi, 404, KVKK adresi |
| `scripts/baglanti-denetle.mjs` | README ve belgelerdeki bağlantıları denetler (`--dis` ile dış adresler) |
| `e2e-canli/duman.spec.ts`, `playwright.canli.config.ts` | Canlı adreste tarayıcı duman testi: dört rolle giriş (masaüstü ve 360 px), talep → teklif → kabul → kapora ve dekont → anlık mesaj, yapay zekâ |

## Yapılandırma

| Dosya | Görev |
|---|---|
| `package.json`, `package-lock.json` | Komutlar, bağımlılıklar ve kilitli sürümler |
| `next.config.ts` | Next.js ayarları: güvenlik başlıkları, önbellek bileşenleri, izinli görsel adresi, Turbopack ile Tailwind |
| `tsconfig.json` | TypeScript ayarları; `@/*` kısayolu `src/*` klasörünü gösterir |
| `eslint.config.mjs` | Next.js ve TypeScript lint kuralları |
| `components.json` | shadcn ayarları (`npx shadcn@latest add` bunu okur) |
| `vitest.config.mts` | Birim testi ayarları; `src/**/*.test.ts(x)` dosyalarını çalıştırır |
| `supabase/config.jsonc` | Yerel Supabase servisleri ve portları |
| `.env.example` | Ortam değişkenlerinin listesi; yerel ve canlı değerlerin nereden geldiği |
| `.nvmrc` | Node sürümü; GitHub Actions da bunu okur |
| `vercel.json` | Vercel ayarı: işlev bölgesi `fra1` (Supabase ile aynı bölge) |
| `.github/workflows/denetim.yml` | Her birleştirme isteğinde gizli anahtar taraması, belge bağlantıları, lint, tip denetimi, test, build; ayrı işlerde yerel Supabase açılıp yetki testleri ve uçtan uca testler |
| `.gitignore` | Depoya girmeyenler (`.env`, derleme çıktıları, `.canli/` örnek veri ve yedek çıktıları) |

## Belgeler ve kurallar

| Yol | Görev |
|---|---|
| `README.md` | Proje dosyası: künye, kurulum, klasör yapısı |
| `PROJE_MAKALESI.md` | Proje makalesi |
| `CLAUDE.md` | Yapay zekâ oturumları için kısa kural özeti |
| `AGENTS.md` | `next dev` üretir; Next.js belgelerinin yerini gösterir, elle düzenlenmez |
| `docs/roadmap/` | Ana plan ve faz dosyaları |
| `docs/TEKNOLOJILER.md` | Sürümler ve seçim nedenleri |
| `docs/DEGERLENDIRME.md` | Vektör modeli karşılaştırması ve önerilerin sonuç tablosu |
| `docs/YAYIN.md` | Ortam değişkenleri (yerel/canlı), canlıya alma adımları, örnek veri, canlıya geçiş denetim listesi, yedek ve geri dönüş, sürüm etiketi, kullanıcının yapacakları |
| `docs/GORSELLER.md` | Her fotoğrafın kaynağı, sahibi ve lisansı |
| `docs/TESLIM.md` | Formun A–F maddelerinin tek tek kontrolü, teslimden önce son kontrol |
| `docs/SUNUM.md` | Canlı sitede tanıtım akışı ve olası sorular |
| `docs/TEST_RAPORU.md` | Güvenlik ve performans bulguları (Faz 13); uçtan uca testler, uç durumlar, ekran denetimi, kullanılabilirlik yönergesi (Faz 14); canlıya geçiş provası ve canlı sonuç tablosu (Faz 16) |
| `docs/SOZLESME.md` | Adlandırma, roller, tablolar, sayfa haritası |
| `docs/oturumlar/` | Oturum kayıtları |
| `.cursor/rules/` | Dört ilkenin ayrıntılı kuralları |

## Komutlar

| Komut | İş |
|---|---|
| `npm run dev` | Geliştirme sunucusu (`http://localhost:3000`) |
| `npm run lint` | ESLint denetimi |
| `npm run typecheck` | Sayfa türlerini üretir ve TypeScript denetimi yapar |
| `npm test` | Birim testleri (`npm run test:izle` değişiklikte yeniden çalıştırır) |
| `npm run build` | Üretim derlemesi ve tip denetimi |
| `npm run start` | Derlenmiş uygulamayı çalıştırma |
| `npm run db:baslat`, `npm run db:durdur` | Yerel Supabase'i açar, kapatır (veriler korunur) |
| `npm run db:durum` | Yerel adresler ve anahtarlar |
| `npm run db:sifirla` | Yerel veritabanını baştan kurar: geçişler ve örnek veri |
| `npm run test:yetki` | Yetki testleri (yerel Supabase açık olmalı; atlanmaz, açık değilse hata verir) |
| `npm run test:e2e` | Uçtan uca testler; uygulamayı derleyip 3100 portunda açar (yerel Supabase açık olmalı; ilk kez `npx playwright install chromium`) |
| `npm run olc:sorgu` | Sorgu sürelerini ölçer; önce `scripts/buyuk-veri.sql` yüklenir |
| `npm run db:tipler` | Veritabanı türlerini yeniden üretir |
| `npm run ai:vektor` | Bekleyen vektörleri Venice ile hesaplar; `VENICE_API_KEY` ister |
| `npm run ai:olc` | Firma aramasını örnek taleplerle ölçer |
| `npm run guvenlik:gizli` | Depoda ve geçmişte gizli anahtar taraması |
| `npm run belge:baglanti` | Belgelerdeki depo içi bağlantılar; `-- --dis` ile dış adresler |
| `npm run canli:ornek-veri` | Canlı örnek veri dosyasını üretir (`.canli/ornek-veri.sql`) |
| `npm run ornek:gorsel -- --yerel` | Örnek ilan ve ürünlere fotoğraf yükler (`--canli` ile bağlı canlı proje); `db:sifirla` sonrasında gerekir |
| `npm run canli:duman -- <adres>` | Canlı adresin HTTP duman testi (`--yerel` ile https ve www atlanır) |
| `npm run test:canli` | Canlı adreste tarayıcı duman testi (`CANLI_ADRES` ve hesap değişkenleri) |
