-- Faz 2 · 6/6: Dosya depoları ve depo yetkileri.
--
--   vergi-levhalari : özel; yol  <kullanici_id>/<dosya>
--   dekontlar       : özel; yol  <kullanici_id>/<anlasma_id>/<dosya>
--   urun-gorselleri : herkese açık okuma; yol  <kullanici_id>/<dosya>
--
-- İzinli türler PDF, JPG, PNG; en fazla 5 MB. Dosya adını sunucu üretir.
-- Dosya içeriği (sihirli bayt) denetimi uygulama katmanındadır.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('vergi-levhalari', 'vergi-levhalari', false, 5242880,
    array['application/pdf', 'image/jpeg', 'image/png']),
  ('dekontlar', 'dekontlar', false, 5242880,
    array['application/pdf', 'image/jpeg', 'image/png']),
  ('urun-gorselleri', 'urun-gorselleri', true, 5242880,
    array['image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Vergi levhası: sahibi yükler ve görür; yönetici görür. Güncelleme ve silme yok
-- (başvuru değişirse yeni dosya yüklenir).
create policy "vergi-levhalari: sahibi yükler" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'vergi-levhalari'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "vergi-levhalari: sahibi ve yönetici okur" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'vergi-levhalari'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.yonetici_mi())
    )
  );

-- Dekont: yalnızca alıcı kendi anlaşmasının klasörüne yükler; anlaşmanın
-- tarafları ve yönetici okur.
create policy "dekontlar: alıcı yükler" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'dekontlar'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.anlasmalar a
      where a.id::text = (storage.foldername(name))[2]
        and a.alici_id = (select auth.uid())
    )
  );

create policy "dekontlar: taraflar ve yönetici okur" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'dekontlar'
    and (
      (select public.yonetici_mi())
      or exists (
        select 1 from public.anlasmalar a
        where a.id::text = (storage.foldername(name))[2]
          and (a.alici_id = (select auth.uid()) or a.saglayici_id = (select auth.uid()))
      )
    )
  );

-- Ürün görseli: herkes okur (depo herkese açık); sahibi kendi klasörüne
-- yükler ve siler.
create policy "urun-gorselleri: herkes okur" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'urun-gorselleri');

create policy "urun-gorselleri: sahibi yükler" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'urun-gorselleri'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "urun-gorselleri: sahibi siler" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'urun-gorselleri'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
