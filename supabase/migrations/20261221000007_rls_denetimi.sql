-- Faz 2 · RLS denetimi: RLS kapalı ya da hiç kuralı olmayan public tablolarını listeler.
-- Sonuç boş olmalıdır. Yetki testleri ve GitHub Actions bunu çağırır.
--
-- security definer gerekçesi: pg_policy ve pg_class kayıtlarını okur; bu
-- katalog bilgisi zaten herkese açıktır, ancak işlev yine de yalnızca
-- service_role çalıştırabilir. Girdi almaz, veri değiştirmez.
create function public.rls_eksik_tablolar()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select c.relname::text
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind in ('r', 'p')
    and (
      not c.relrowsecurity
      or not exists (select 1 from pg_catalog.pg_policy p where p.polrelid = c.oid)
    )
  order by c.relname;
$$;

revoke execute on function public.rls_eksik_tablolar() from public, anon, authenticated;
grant execute on function public.rls_eksik_tablolar() to service_role;
