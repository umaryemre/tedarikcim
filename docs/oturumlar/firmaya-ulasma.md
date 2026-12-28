# Firma Sayfasından Ulaşma

| | |
|---|---|
| **Tarih** | 28 Aralık 2026 |
| **Model** | Opus 5.6 |
| **Dal** | `firmaya-ulasma` |

- Firma sayfasında "Teklif iste" ve "Mesaj gönder" düğmeleri, firmanın satıştaki ürünleri.
- "Teklif iste": açık taleplerden biri seçilir ya da firma seçili yeni talep açılır; firmaya bildirim gider.
- "Mesaj gönder": teklif olmadan yazışma. Numaralar gizlenir; yanıt gelene kadar en fazla 5 mesaj, günde en fazla 20 yeni firma.
- Geçiş `20261228000020`: `teklif_istekleri` tablosu, `sohbetler.firma_id`, ilgili işlevler. Canlıya uygulanmadan kod yayına alınmaz.

| Denetim | Sonuç |
|---|---|
| `lint`, `typecheck`, `build`, `guvenlik:gizli`, `belge:baglanti` | Geçti |
| `npm test` / `test:yetki` | 548 / 337 geçti |
| `test:e2e` | 39 testin 37'si ilk turda; ikisi (yeni testteki düğme adı düzeltildi, klavye testi geçici) yeniden çalıştırılınca üçer kez geçti |
| Ekranlar | 360 ve 1280 px'te bakıldı |
