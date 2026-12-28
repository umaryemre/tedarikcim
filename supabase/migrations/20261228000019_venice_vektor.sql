-- Benzerlik araması yerel modelden Venice'in text-embedding-qwen3-8b modeline geçti
-- (768 boyut). İki modelin vektörleri karşılaştırılamaz: eskiler boşaltılır, sunucu
-- yenilerini sıradaki işlemde ya da `npm run ai:vektor` ile hesaplar.
update public.arama_kayitlari set vektor = null where vektor is not null;

-- Yeni modelle yeniden ölçülen eşik (docs/DEGERLENDIRME.md). "Seri üretim" gibi
-- yetenekler her işe biraz benzer; onlardan daha yüksek benzerlik istenir.
create or replace function public.eslesme_esigi(p_tur text)
returns real
language sql
immutable
set search_path = ''
as $$ select case p_tur when 'yetenek' then 0.55 else 0.44 end::real $$;
