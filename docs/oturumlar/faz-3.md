# Faz 3 Oturum Kaydı – Kimlik, Profil ve Doğrulama

| | |
|---|---|
| **Tarih** | 21 Aralık 2026 |
| **Model / efor** | Opus 5.5 |
| **Dal** | `faz-3-kimlik` |
| **Birleştirme isteği** | https://github.com/umaryemre/tedarikcim/pull/7 |

## Yapılanlar

- Supabase istemcileri (sunucu, tarayıcı, yönetim), `src/proxy.ts` ile oturum yenileme, istek başına bir kez okunan oturum ve roller.
- Kayıt (çoklu rol), giriş, çıkış, e-posta onayı, parola sıfırlama; profil, hesap türü ve firma düzenleme.
- Doğrulama başvurusu, durum ve ret gerekçesi ekranı; yöneticinin onay/ret ekranı (onay pencereli, sayfalı).
- Tek form kalıbı (`IslemFormu` + alan bileşenleri), tek "Doğrulanmış" rozeti, role göre menü.
- Yeni geçiş: `hiz_sinirlari` tablosu (RLS açık, açık `grant`), çoklu rol kaydı, sağlama basamağı ve levha yolu denetimi, firma adı koruması.

## Sonuçlar

| Denetim | Sonuç |
|---|---|
| `npm run lint`, `typecheck`, `build` | Geçti |
| `npm test` | 59 test geçti (8 dosya) |
| `npm run test:yetki` | 109 test geçti (6 dosya); 11'i bu fazda eklendi |
| Tarayıcı, 360 px | Kayıt, e-posta onayı, giriş, profil, firma, başvuru, ret, yeniden başvuru, onay, parola sıfırlama; yatay kaydırma yok |
| Tarayıcı, 1280 px | Dört deneme hesabıyla giriş: alıcı yalnızca Profil; üretici ve toptancı Doğrulama ve Profil; yönetici Başvurular ve Profil |
| Yetkisiz erişim | Başka firmanın levha adresi alıcı, üretici ve toptancıya 404 verdi; yönetim sayfası üç role de kapalı |
| Geçersiz vergi numarası | Tarayıcıda, tarayıcı denetimi atlanıp sunucuya gönderilince ve doğrudan API'de reddedildi |
| Hız sınırı | Aynı e-postayla 11. giriş denemesi durduruldu |
| Gizli anahtar | Derlenen istemci kodunda anahtar ya da adı yok |
| GitHub Actions | `denetim` (56 sn) ve `yetki` (1 dk 35 sn) işleri geçti |

Tarayıcı denemesinde bulunup düzeltilen hata: oturumlu ön yüklemede Supabase istemcisinin saat okuması Next.js günlüğüne hata yazıyordu; oturum okuma `connection()` ile istek anına bağlandı.

## Varsayımlar

- **E-posta onayı açıldı.** Kapalıyken kayıt yanıtı e-postanın kayıtlı olduğunu belli ediyordu. Bağlantı sayfada düğmeyle onaylanır; posta tarayıcıları bağlantıyı tüketemez.
- **11 haneli T.C. kimlik numarası da kabul edilir:** şahıs işletmelerinin vergi numarası budur.
- **Firma adı inceleme sırasında ve rozetten sonra kilitlidir;** yoksa rozet başka bir adın yanında kalırdı. Ad değişikliği için yol Faz 10'da yönetici panelinde düşünülmeli.
- **Kapora oranı ve yetenekler yalnızca üreticide görünür** (faz dosyasındaki gibi). Toptancının oranı varsayılan yüzde 30 kalır.
- Yetenekler sabit listedendir; Faz 5'teki filtre aynı sözcükleri kullanabilir.
- Üretici ve toptancı menüleri bugün aynıdır; farkları kendi sayfaları açıldıkça (Faz 5-6) oluşur.
- Giriş sonrası yönetici başvurulara, diğerleri profile gider; Faz 4'te akış sayfasına çevrilebilir (`baslangicYolu`).

## Mevcut testte değişiklik

`tests/yetki/kimlik.test.ts` içindeki `9876543210` sağlama basamağı tutmadığı için `9876543217` yapıldı. Beklentiler değişmedi.

## Kalanlar

- Örnek verideki başvuruların levha dosyası yoktur ve vergi numaraları rastgeledir; yönetici bu levhaları açınca "bulunamadı" yanıtını görür. Demo için gerçek dosya yüklenmiş bir başvuru kullanılmalı.
- **Faz 16:** e-posta onayı, "mevcut parolayı iste" ayarı, en az 8 karakter ve iki e-posta şablonu canlı projede panelden girilmeli. Bütün girişler tek sunucu adresinden geleceği için Supabase Auth'un IP başına giriş sınırı da yükseltilmeli. IP sayacı `x-forwarded-for` başlığına dayanır; bu başlığı ezen bir barındırma (Vercel) varsayılır.
- Yerel Supabase bu fazda çalışma ağacından başlatıldı. Birleştirmeden sonra ana klasörde `npm run db:durdur` ve `npm run db:baslat` çalıştırılmalı; e-posta şablonları o klasörden okunur.
- **Vercel depoya bağlı görünüyor** (birleştirme isteğinde önizleme derlendi). Orada Supabase değişkenleri yoksa tanıtım sayfası açılır, giriş ve kayıt "İşlem tamamlanamadı" der. Canlıya bu fazda bağlanılmadı.
- Oturum çerezi, Faz 8'deki anlık mesaj tarayıcı istemcisi gerektirdiği için `httpOnly` değildir.

## Rapor

1. Kayıt (çoklu rol), e-posta onayı, giriş, çıkış, parola sıfırlama, profil ve firma düzenleme bitti.
2. Vergi levhalı doğrulama başvurusu, ret gerekçesi ve yöneticinin onay/ret ekranı bitti.
3. Yeni geçiş: hız sınırı tablosu, çoklu rol kaydı, vergi numarası ve levha yolu denetimi, firma adı koruması.
4. Lint, typecheck ve build geçti; 59 birim ve 109 yetki testi geçti; GitHub Actions'ın iki işi de geçti.
5. Tarayıcıda 360 px ve 1280 px'te bütün akış ve dört rol denendi; başkasının levhası 404 verdi.
6. Mevcut bir testteki geçersiz vergi numarası geçerli olanla değiştirildi; beklentiler aynı.
7. Birleştirmeden sonra ana klasörde: `npm install`, `npm run db:durdur`, `npm run db:baslat`, `npm run db:sifirla`, `.env.local`.
8. Eksik: örnek başvuruların levha dosyası yok. Canlı Supabase ve e-posta ayarları Faz 16'ya kaldı.
