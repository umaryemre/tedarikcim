-- Faz 4: Akış ve ilanlar. İlan görselleri, akış dizini, tek seferde kayıt
-- işlevleri, kaldırılan ilanın korunması ve ilan açma sınırı.

-- ---------------------------------------------------------------------------
-- Akış dizini: tür süzgeci olmadan, tarih ve kimlik üzerinden imleçle sayfalama.
-- ---------------------------------------------------------------------------
create index gonderiler_akis_tarih_idx
  on public.gonderiler (olusturulma desc, id desc)
  where durum = 'yayinda';

-- "İlanlarım" aynı imleci kullanır; Faz 2'deki dizin kimliği içermiyordu.
drop index public.gonderiler_sahip_idx;
create index gonderiler_sahip_idx
  on public.gonderiler (sahip_id, olusturulma desc, id desc);

-- ---------------------------------------------------------------------------
-- gonderi_gorselleri: ilan başına en fazla 5 görsel (sira 0-4, tekil).
-- Tekillik işlem sonunda denetlenir; düzenlemede sıra değişebilsin diye.
-- ---------------------------------------------------------------------------
create table public.gonderi_gorselleri (
  id uuid primary key default gen_random_uuid(),
  gonderi_id uuid not null references public.gonderiler (id) on delete cascade,
  yol text not null
    constraint gonderi_gorselleri_yol_bicim
      check (yol ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$'),
  sira smallint not null
    constraint gonderi_gorselleri_sira_aralik check (sira between 0 and 4),
  olusturulma timestamptz not null default now(),
  constraint gonderi_gorselleri_yol_tekil unique (yol),
  constraint gonderi_gorselleri_sira_tekil unique (gonderi_id, sira)
    deferrable initially deferred
);

alter table public.gonderi_gorselleri enable row level security;
revoke all on table public.gonderi_gorselleri from anon, authenticated;
grant select, insert, update, delete on table public.gonderi_gorselleri to service_role;
grant select on table public.gonderi_gorselleri to anon, authenticated;
grant insert (gonderi_id, yol, sira) on table public.gonderi_gorselleri to authenticated;
grant update (sira) on table public.gonderi_gorselleri to authenticated;
grant delete on table public.gonderi_gorselleri to authenticated;

-- Okuma ilanın görünürlüğünü izler (alt sorgu gonderiler kuralından geçer).
create policy "gonderi_gorselleri: ilanı görebilen okur" on public.gonderi_gorselleri
  for select to anon, authenticated
  using (exists (select 1 from public.gonderiler g where g.id = gonderi_id));

-- Yol, ekleyenin kendi klasöründe olmalıdır: başkasının görsel yolunu kendi
-- ilanına yazan kişi, o görsel için imzalı bağlantı alamasın.
create policy "gonderi_gorselleri: ilan sahibi ekler" on public.gonderi_gorselleri
  for insert to authenticated
  with check (
    starts_with(yol, (select auth.uid())::text || '/')
    and exists (
      select 1 from public.gonderiler g
      where g.id = gonderi_id and g.sahip_id = (select auth.uid()) and g.durum <> 'kaldirildi'
    )
  );

create policy "gonderi_gorselleri: ilan sahibi sıralar" on public.gonderi_gorselleri
  for update to authenticated
  using (exists (
    select 1 from public.gonderiler g
    where g.id = gonderi_id and g.sahip_id = (select auth.uid()) and g.durum <> 'kaldirildi'
  ))
  with check (exists (
    select 1 from public.gonderiler g
    where g.id = gonderi_id and g.sahip_id = (select auth.uid()) and g.durum <> 'kaldirildi'
  ));

create policy "gonderi_gorselleri: ilan sahibi siler" on public.gonderi_gorselleri
  for delete to authenticated
  using (exists (
    select 1 from public.gonderiler g
    where g.id = gonderi_id and g.sahip_id = (select auth.uid()) and g.durum <> 'kaldirildi'
  ));

-- ---------------------------------------------------------------------------
-- Görsel deposu özeldir: "yalnızca doğrulanmış" ilanın görseli herkese açık
-- bir adresten okunamasın. İstemciye depo kuralı bilerek yazılmaz; dosyayı
-- içerik denetiminden sonra sunucu yükler, sunucu imzalı bağlantıyla açar.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gonderi-gorselleri', 'gonderi-gorselleri', false, 5242880,
        array['image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Yöneticinin kaldırdığı ilanı sahibi yeniden yayınlayamaz ya da düzenleyemez.
-- Faz 2 kuralı yalnızca yeni durumu denetliyordu.
-- ---------------------------------------------------------------------------
drop policy "gonderiler: sahibi düzenler" on public.gonderiler;
create policy "gonderiler: sahibi düzenler" on public.gonderiler
  for update to authenticated
  using (sahip_id = (select auth.uid()) and durum <> 'kaldirildi')
  with check (sahip_id = (select auth.uid()) and durum <> 'kaldirildi');

-- ---------------------------------------------------------------------------
-- Kullanıcı başına ilan açma sınırı: saatte 20.
--
-- Sunucu işlemi de deneme sayar (src/lib/yetki/hiz-siniri.ts); bu tetikleyici
-- sunucu işlemini atlayıp API'ye doğrudan yazanı durdurur. Kilit, eşzamanlı
-- isteklerin sınırı birlikte aşmasını önler. Sunucu yolu (auth.uid() boş)
-- etkilenmez. security definer değildir: kullanıcı kendi ilanlarını görür.
-- ---------------------------------------------------------------------------
create function public.ilan_sinirini_denetle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('ilan:' || new.sahip_id::text, 0));
  if (
    select count(*) from public.gonderiler g
    where g.sahip_id = new.sahip_id and g.olusturulma > now() - interval '1 hour'
  ) >= 20 then
    raise exception 'Saatlik ilan sınırı aşıldı.' using errcode = 'PT429';
  end if;
  return new;
end;
$$;

revoke execute on function public.ilan_sinirini_denetle() from public, anon, authenticated;

create trigger gonderiler_sinir before insert on public.gonderiler
  for each row execute function public.ilan_sinirini_denetle();

-- ---------------------------------------------------------------------------
-- İlanın firması: kartta firma adı ve rozeti tek sorguda gelsin diye hesaplanan
-- ilişki. Çağıranın yetkisiyle çalışır; firmalar tablosu zaten herkese açıktır.
-- ---------------------------------------------------------------------------
create function public.firma(public.gonderiler)
returns setof public.firmalar
rows 1
language sql
stable
set search_path = ''
as $$
  select f.* from public.firmalar f where f.sahip_id = $1.sahip_id;
$$;

revoke execute on function public.firma(public.gonderiler) from public;
grant execute on function public.firma(public.gonderiler) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- İlanı parçaları ve görselleriyle tek işlemde kaydeden işlevler.
--
-- İkisi de çağıranın yetkisiyle (security invoker) çalışır; yetkiyi yukarıdaki
-- RLS kuralları denetler. p_parcalar: [{ "id"?, "ad", "aciklama"?, "adet" }].
-- Parça listesi yalnızca üretim talebinde saklanır.
-- ---------------------------------------------------------------------------
create function public.gonderi_ac(
  p_tur public.gonderi_turu,
  p_baslik text,
  p_aciklama text,
  p_kategori_id uuid,
  p_adet integer,
  p_sehir text,
  p_gorunurluk public.gorunurluk,
  p_son_tarih date default null,
  p_parcalar jsonb default '[]'::jsonb,
  p_gorseller text[] default '{}'
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.gonderiler (
    sahip_id, tur, baslik, aciklama, kategori_id, adet, sehir, gorunurluk, son_tarih
  ) values (
    (select auth.uid()), p_tur, p_baslik, p_aciklama, p_kategori_id, p_adet, p_sehir,
    p_gorunurluk, p_son_tarih
  ) returning id into v_id;

  if p_tur = 'uretim_talebi' then
    insert into public.gonderi_parcalari (gonderi_id, ad, aciklama, adet, sira)
    select v_id, p.oge ->> 'ad', p.oge ->> 'aciklama', (p.oge ->> 'adet')::integer, p.sira
    from jsonb_array_elements(p_parcalar) with ordinality as p (oge, sira);
  end if;

  insert into public.gonderi_gorselleri (gonderi_id, yol, sira)
  select v_id, g.yol, g.sira - 1
  from unnest(p_gorseller) with ordinality as g (yol, sira);

  return v_id;
end;
$$;

-- Tür değiştirilemez. Listede kalan parçanın kimliği korunur. Dönüş, ilandan
-- çıkarılan görsellerin yollarıdır; dosyaları sunucu siler. İlan bulunamazsa ya
-- da çağıranın değilse 42501 hatası verir.
create function public.gonderi_duzenle(
  p_id uuid,
  p_baslik text,
  p_aciklama text,
  p_kategori_id uuid,
  p_adet integer,
  p_sehir text,
  p_gorunurluk public.gorunurluk,
  p_son_tarih date default null,
  p_parcalar jsonb default '[]'::jsonb,
  p_kalan_gorseller uuid[] default '{}',
  p_yeni_gorseller text[] default '{}'
)
returns text[]
language plpgsql
set search_path = ''
as $$
declare
  v_tur public.gonderi_turu;
  v_kalan integer;
  v_silinen text[];
begin
  update public.gonderiler
  set baslik = p_baslik, aciklama = p_aciklama, kategori_id = p_kategori_id,
      adet = p_adet, sehir = p_sehir, gorunurluk = p_gorunurluk, son_tarih = p_son_tarih
  where id = p_id and sahip_id = (select auth.uid())
  returning tur into v_tur;
  if not found then
    raise exception 'İlan bulunamadı ya da düzenleme yetkisi yok.' using errcode = '42501';
  end if;

  if v_tur = 'uretim_talebi' then
    delete from public.gonderi_parcalari
    where gonderi_id = p_id
      and id not in (
        select (p.oge ->> 'id')::uuid
        from jsonb_array_elements(p_parcalar) as p (oge)
        where p.oge ->> 'id' is not null
      );

    update public.gonderi_parcalari as hedef
    set ad = p.oge ->> 'ad', aciklama = p.oge ->> 'aciklama',
        adet = (p.oge ->> 'adet')::integer, sira = p.sira
    from jsonb_array_elements(p_parcalar) with ordinality as p (oge, sira)
    where hedef.gonderi_id = p_id and hedef.id = (p.oge ->> 'id')::uuid;

    -- Kimliği olmayan ya da bu ilana ait olmayan satır yeni parça sayılır.
    insert into public.gonderi_parcalari (gonderi_id, ad, aciklama, adet, sira)
    select p_id, p.oge ->> 'ad', p.oge ->> 'aciklama', (p.oge ->> 'adet')::integer, p.sira
    from jsonb_array_elements(p_parcalar) with ordinality as p (oge, sira)
    where not exists (
      select 1 from public.gonderi_parcalari v
      where v.gonderi_id = p_id and v.id = (p.oge ->> 'id')::uuid
    );
  end if;

  with silinen as (
    delete from public.gonderi_gorselleri
    where gonderi_id = p_id and id <> all (p_kalan_gorseller)
    returning yol
  )
  select coalesce(array_agg(yol), '{}') into v_silinen from silinen;

  update public.gonderi_gorselleri as hedef
  set sira = s.sira - 1
  from (
    select id, row_number() over (order by array_position(p_kalan_gorseller, id)) as sira
    from public.gonderi_gorselleri
    where gonderi_id = p_id
  ) as s
  where hedef.id = s.id;
  get diagnostics v_kalan = row_count;

  insert into public.gonderi_gorselleri (gonderi_id, yol, sira)
  select p_id, g.yol, v_kalan + g.sira - 1
  from unnest(p_yeni_gorseller) with ordinality as g (yol, sira);

  return v_silinen;
end;
$$;

revoke execute on function public.gonderi_ac(
  public.gonderi_turu, text, text, uuid, integer, text, public.gorunurluk, date, jsonb, text[]
) from public, anon;
grant execute on function public.gonderi_ac(
  public.gonderi_turu, text, text, uuid, integer, text, public.gorunurluk, date, jsonb, text[]
) to authenticated;

revoke execute on function public.gonderi_duzenle(
  uuid, text, text, uuid, integer, text, public.gorunurluk, date, jsonb, uuid[], text[]
) from public, anon;
grant execute on function public.gonderi_duzenle(
  uuid, text, text, uuid, integer, text, public.gorunurluk, date, jsonb, uuid[], text[]
) to authenticated;
