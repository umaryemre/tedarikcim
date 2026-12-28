# Benzerlik Aramasının Venice'e Taşınması

| | |
|---|---|
| **Tarih** | 28 Aralık 2026 |
| **Model** | Opus 5.6 |
| **Dal** | `venice-benzerlik` |

- Yerel vektör modeli (215 MB, Vercel'de çalışmıyordu) yerine Venice `text-embedding-qwen3-8b`. `@huggingface/transformers` kaldırıldı.
- Venice'e giden her metinde telefon, e-posta, IBAN ve vergi numarası gizlenir; KVKK metnine aktarım eklendi.
- Geçiş `20261228000019`: eski vektörler boşaltılır, benzerlik eşiği 0,34'ten 0,44'e çıkar.
- Arama kapalıyken "biraz sonra deneyin" yerine sonuçların sözcüklere göre listelendiği yazar.

| Denetim | Sonuç |
|---|---|
| Değerlendirme (53 + 25 talep) | Doğru firma ilk beşte 47/53 (önce 47/53); ilgisizde öneri yok 23/25 (önce 21/25) |
| `lint`, `typecheck`, `build`, `guvenlik:gizli` | Geçti |
| `npm test` / `test:yetki` / `test:e2e` | 546 / 327 / 37 geçti |
| Tarayıcıda gerçek Venice ile üç arama (yerel) | İkisi doğru firmayı ilk sırada buldu, ilgisiz aramada firma önerilmedi |

**Ek (28 Aralık 2026, dal `benzerlik-bekleme`):** Venice yanıtı 5-6 saniyeye çıkınca arama 4 saniyelik sınıra takılıyordu. Sınır 10 saniye oldu; aranan metnin vektörü 30 gün saklanır, geciken hesap arkada bitirilir.
