-- Canlı veritabanı denetimi. Yalnızca okur; Supabase → SQL Editor'de ya da
--   psql "$CANLI_VERITABANI" -f scripts/canli-denetim.sql
-- ile çalıştırılır. Her satırın "durum" sütunu "tamam" olmalıdır.
-- Geçişlerden sonra, örnek veri yüklendikten sonra ve teslimden önce çalıştırılır
-- (docs/YAYIN.md → "Canlıya geçiş denetim listesi").

with denetim(sira, ad, tamam, ayrinti) as (
  select 1, 'Her tabloda RLS açık ve kuralı var',
         not exists (select 1 from public.rls_eksik_tablolar()),
         coalesce((select string_agg(t::text, ', ') from public.rls_eksik_tablolar() t), '')
  union all
  select 2, 'Askı engeli bütün yazılan tablolarda',
         not exists (select 1 from public.askida_eksik_tablolar()),
         coalesce((select string_agg(t::text, ', ') from public.askida_eksik_tablolar() t), '')
  union all
  select 3, 'Geçiş sayısı depodakiyle aynı (18)',
         (select count(*) from supabase_migrations.schema_migrations) = 18,
         (select count(*)::text || ' geçiş' from supabase_migrations.schema_migrations)
  union all
  select 4, 'pg_cron ve vector eklentileri açık',
         (select count(*) from pg_extension where extname in ('pg_cron', 'vector')) = 2,
         (select string_agg(extname, ', ') from pg_extension where extname in ('pg_cron', 'vector'))
  union all
  select 5, 'Puanları açan zamanlanmış iş tanımlı ve etkin',
         exists (select 1 from cron.job where jobname = 'suresi-dolan-puanlari-ac' and active),
         coalesce((select schedule from cron.job where jobname = 'suresi-dolan-puanlari-ac'), 'yok')
  union all
  select 6, 'Zamanlanmış işin son çalışması başarılı',
         coalesce((select d.status = 'succeeded' from cron.job_run_details d
                   join cron.job j using (jobid)
                   where j.jobname = 'suresi-dolan-puanlari-ac'
                   order by d.start_time desc limit 1), true),
         coalesce((select d.status || ' ' || d.start_time::text from cron.job_run_details d
                   join cron.job j using (jobid)
                   where j.jobname = 'suresi-dolan-puanlari-ac'
                   order by d.start_time desc limit 1), 'henüz çalışmadı')
  union all
  select 7, 'Deneme yöneticisi yok (örnek alan adında yönetici rolü yok)',
         not exists (select 1 from public.kullanici_rolleri r join auth.users u on u.id = r.kullanici_id
                     where r.rol = 'yonetici' and u.email like '%@ornek.tedarikcim.test'),
         ''
  union all
  select 8, 'En az bir gerçek yönetici var',
         exists (select 1 from public.kullanici_rolleri r join auth.users u on u.id = r.kullanici_id
                 where r.rol = 'yonetici' and u.email not like '%@ornek.tedarikcim.test'),
         (select count(*)::text || ' yönetici' from public.kullanici_rolleri where rol = 'yonetici')
  union all
  select 9, 'Yerel deneme parolası kullanılmıyor',
         not exists (select 1 from auth.users
                     where encrypted_password = extensions.crypt('Deneme1234!', encrypted_password)),
         ''
  union all
  select 10, 'Örnek firmaların adı "(Örnek)" ile bitiyor',
         not exists (select 1 from public.firmalar f join auth.users u on u.id = f.sahip_id
                     where u.email like '%@ornek.tedarikcim.test' and f.ad not like '% (Örnek)'),
         (select count(*)::text || ' örnek firma' from public.firmalar where ad like '% (Örnek)')
  union all
  select 11, 'Depolar özel (vergi levhası, dekont, itiraz eki)',
         not exists (select 1 from storage.buckets
                     where id in ('vergi-levhalari', 'dekontlar', 'itiraz-ekleri') and public),
         (select string_agg(id || case when public then ' (açık)' else '' end, ', ' order by id) from storage.buckets)
)
select sira, ad, case when tamam then 'tamam' else 'SORUN' end as durum, ayrinti
from denetim
order by sira;
