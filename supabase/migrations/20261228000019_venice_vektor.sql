-- Benzerlik araması yerel modelden Venice'in text-embedding-qwen3-8b modeline geçti
-- (768 boyut). İki modelin vektörleri karşılaştırılamaz: eskiler boşaltılır, sunucu
-- yenilerini sıradaki işlemde ya da `npm run ai:vektor` ile hesaplar.
update public.arama_kayitlari set vektor = null where vektor is not null;
