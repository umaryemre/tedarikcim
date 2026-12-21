# Yol Haritası (Roadmap)

Bu klasör ana planı ([PLAN.md](PLAN.md)) ve projenin faz faz yol haritasını tutar (formun C-a ve C-c maddeleri).

Her faz için bir dosya bulunur: `faz-0.md` … `faz-16.md`. Her dosya işaret kutulu bir yapılacaklar listesidir ve şu bölümlerden oluşur:

- **Önce oku:** oturumun okuyacağı belge ve bölümler; gerisi açılmaz
- **Amaç:** fazın sonunda ne elde edilecek
- **Yapılacaklar:** işaret kutulu görev listesi
- **Dokunulacak alanlar:** değişecek klasör ve dosyalar
- **Kabul ölçütleri:** fazın bittiğini gösteren denetlenebilir koşullar
- **Kapsam dışı:** bu fazda yapılmayacaklar
- **Dört ilke:** güvenlik, performans, kullanıcı deneyimi ve tasarım açısından bu faza özgü maddeler

Fazların genel listesi ve sırası [PLAN.md](PLAN.md) dosyasının 5. bölümündedir.

## Token dostu düzen (form C-c)

- Her faz ayrı dosyada ve ayrı sohbette yürür; bir sohbet yalnızca kendi faz dosyasını açar.
- Faz dosyası en fazla 80 satırdır ve kendi başına yeter: ana planı ya da diğer fazları okumak gerekmez.
- Dosyanın başındaki "Önce oku" satırı, hangi belgenin hangi bölümünün okunacağını söyler.
- Kod tabanı taranmaz; dosya yerleri `docs/KOD_HARITASI.md` içindedir ve her faz sonunda güncellenir.
- Faz sonunda en fazla 10 satır rapor verilir; ayrıntı `docs/oturumlar/` altına yazılır.

## Fazlar

| Faz | Bittiğinde | Durum |
|---|---|---|
| [Faz 0 – Kurulum ve belgeler](faz-0.md) | Belgeler GitHub'da, boş uygulama derlenir | Tamamlandı |
| [Faz 1 – Teknik altyapı](faz-1.md) | Denetimler yerelde ve GitHub'da geçer | Tamamlandı |
| [Faz 2 – Veri modeli ve yetki](faz-2.md) | Yetki testleri geçer | Tamamlandı |
| [Faz 3 – Kimlik, profil ve doğrulama](faz-3.md) | Dört rolle giriş yapılır | Tamamlandı |
| [Faz 4 – Akış ve ilanlar](faz-4.md) | İlan açılır, doğru kişilere görünür | Tamamlandı |
| [Faz 5 – Arama ve toptan stok](faz-5.md) | İlan aranıp bulunur, adede göre fiyat doğru çıkar | Tamamlandı |
| [Faz 6 – Teklif](faz-6.md) | Bir talebe üç teklif gelir, karşılaştırılır, biri kabul edilir | Tamamlandı |
| [Faz 7 – Anlaşma ve sipariş](faz-7.md) | Bir sipariş baştan sona yürür | Tamamlandı |
| [Faz 8 – Mesajlaşma ve bildirim](faz-8.md) | İki hesap anlık yazışır, bildirim alır | Tamamlandı |
| [Faz 9 – Puanlama ve itiraz](faz-9.md) | İtiraz karara bağlanır, puan profile yansır | Başlamadı |
| [Faz 10 – Yönetici paneli](faz-10.md) | Her yönetici kararı kayda geçer | Başlamadı |
| [Faz 11 – AI: talep ve parça](faz-11.md) | "Elektrikli yükselen masa" talebi parçalara ayrılır | Başlamadı |
| [Faz 12 – AI: arama ve eşleştirme](faz-12.md) | Parçalara uygun üretici önerilir | Başlamadı |
| [Faz 13 – Güvenlik ve performans denetimi](faz-13.md) | Kritik bulgular kapatılır | Başlamadı |
| [Faz 14 – Testler ve uç durumlar](faz-14.md) | Dört senaryo geçer, rapor yazılır | Başlamadı |
| [Faz 15 – Yayına hazırlık](faz-15.md) | Uygulama canlıya alınabilir durumda | Başlamadı |
| [Faz 16 – Canlı yayın ve teslim](faz-16.md) | Site alan adında SSL ile açık | Başlamadı |
