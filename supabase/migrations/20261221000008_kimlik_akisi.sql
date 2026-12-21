-- Faz 3: Kayıtta birden fazla rol, hız sınırı, doğrulama başvurusu ve firma
-- adı korumaları.

-- ---------------------------------------------------------------------------
-- Kayıtta birden fazla rol
--
-- Kayıt formu rolleri `roller` dizisiyle gönderir; tekil `rol` alanı (örnek
-- veri ve testler) çalışmaya devam eder. Yönetici rolü burada asla verilmez.
-- security definer gerekçesi Faz 2 geçişindekiyle aynıdır.
-- ---------------------------------------------------------------------------
create or replace function public.yeni_kullanici_hazirla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_roller jsonb := new.raw_user_meta_data -> 'roller';
begin
  insert into public.profiller (id, ad_soyad)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'ad_soyad', ''), 120));

  insert into public.kullanici_rolleri (kullanici_id, rol)
  select distinct new.id, secilen.rol::public.rol
  from (
    select new.raw_user_meta_data ->> 'rol' as rol
    union all
    select jsonb_array_elements_text(
      case when jsonb_typeof(v_roller) = 'array' then v_roller else '[]'::jsonb end
    )
  ) as secilen
  where secilen.rol in ('alici', 'uretici', 'toptanci');

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- hiz_sinirlari: giriş, kayıt, parola sıfırlama ve başvuru denemelerinin sayacı
--
-- Anahtar, eylem adı ile e-posta/IP bilgisinin SHA-256 özetidir; açık e-posta
-- ya da IP saklanmaz. Tabloya yalnızca sunucu (service_role) erişir.
-- ---------------------------------------------------------------------------
create table public.hiz_sinirlari (
  id uuid primary key default gen_random_uuid(),
  anahtar text not null
    constraint hiz_sinirlari_anahtar_uzunluk check (char_length(anahtar) between 1 and 128),
  sayac integer not null default 1
    constraint hiz_sinirlari_sayac_pozitif check (sayac > 0),
  bitis timestamptz not null,
  olusturulma timestamptz not null default now(),
  constraint hiz_sinirlari_anahtar_tekil unique (anahtar)
);

create index hiz_sinirlari_bitis_idx on public.hiz_sinirlari (bitis);

alter table public.hiz_sinirlari enable row level security;
revoke all on table public.hiz_sinirlari from anon, authenticated;
grant select, insert, update, delete on table public.hiz_sinirlari to service_role;

create policy "hiz_sinirlari: istemciye kapalı" on public.hiz_sinirlari
  for all to anon, authenticated
  using (false)
  with check (false);

-- Denemeyi sayar; sınır aşılmadıysa true döner. Sayma tek komutta yapılır,
-- eşzamanlı istekler sınırı aşamaz. security definer değildir: çağıran
-- service_role tablo yetkisini kendisi taşır.
create function public.hiz_siniri_dene(p_anahtar text, p_sinir integer, p_saniye integer)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_sayac integer;
begin
  -- Süresi dolan kayıtlar birikmesin; bir çağrıda az sayıda satır silinir.
  delete from public.hiz_sinirlari
  where id in (
    select h.id from public.hiz_sinirlari h
    where h.bitis < now() - interval '1 day'
    order by h.bitis
    limit 50
    for update skip locked
  );

  insert into public.hiz_sinirlari as h (anahtar, bitis)
  values (p_anahtar, now() + make_interval(secs => p_saniye))
  on conflict (anahtar) do update
    set sayac = case when h.bitis <= now() then 1 else h.sayac + 1 end,
        bitis = case when h.bitis <= now() then excluded.bitis else h.bitis end
  returning h.sayac into v_sayac;

  return v_sayac <= p_sinir;
end;
$$;

revoke execute on function public.hiz_siniri_dene(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hiz_siniri_dene(text, integer, integer) to service_role;

-- ---------------------------------------------------------------------------
-- Vergi numarası sağlama basamağı
--
-- src/lib/dogrulama/kurallar.ts ile aynı kural: 10 hane VKN, 11 hane TCKN.
-- Sunucu işlemi atlanıp API'ye doğrudan yazılsa da geçersiz numara giremez.
-- ---------------------------------------------------------------------------
create function public.vergi_no_gecerli(p_no text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  r integer[];
  v_toplam integer := 0;
  v_ara integer;
begin
  if p_no is null or p_no !~ '^[0-9]{10,11}$' then
    return false;
  end if;
  r := string_to_array(p_no, null)::integer[];

  if cardinality(r) = 10 then
    for i in 1..9 loop
      v_ara := (r[i] + 10 - i) % 10;
      v_toplam := v_toplam
        + case when v_ara = 9 then 9 else (v_ara * (1 << (10 - i))) % 9 end;
    end loop;
    return (10 - v_toplam % 10) % 10 = r[10];
  end if;

  return r[1] <> 0
    and (((r[1] + r[3] + r[5] + r[7] + r[9]) * 7 - (r[2] + r[4] + r[6] + r[8])) % 10 + 10) % 10 = r[10]
    and (r[1] + r[2] + r[3] + r[4] + r[5] + r[6] + r[7] + r[8] + r[9] + r[10]) % 10 = r[11];
end;
$$;

revoke execute on function public.vergi_no_gecerli(text) from public, anon;
grant execute on function public.vergi_no_gecerli(text) to authenticated, service_role;

-- Başvuru kuralı: levha yolu başvuranın kendi klasöründe, vergi numarası
-- geçerli ve firma henüz doğrulanmamış olmalıdır.
drop policy "dogrulama_basvurulari: üretici ve toptancı kendi firması için başvurur"
  on public.dogrulama_basvurulari;

create policy "dogrulama_basvurulari: üretici ve toptancı kendi firması için başvurur"
  on public.dogrulama_basvurulari
  for insert to authenticated
  with check (
    basvuran_id = (select auth.uid())
    and ((select public.rol_var_mi('uretici')) or (select public.rol_var_mi('toptanci')))
    and starts_with(levha_yolu, (select auth.uid())::text || '/')
    and public.vergi_no_gecerli(vergi_no)
    and exists (
      select 1 from public.firmalar f
      where f.id = firma_id and f.sahip_id = (select auth.uid()) and not f.dogrulandi
    )
  );

-- ---------------------------------------------------------------------------
-- Rozet alındıktan sonra firma adı değiştirilemez
--
-- Rozet, yöneticinin vergi levhasında gördüğü ada verilir. Ad sonradan
-- değişirse rozet başka bir firma adının yanında görünürdü. İnceleme
-- sürerken de ad sabittir. Sunucu yolu (auth.uid() boş) etkilenmez.
-- ---------------------------------------------------------------------------
create function public.firma_adini_koru()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.ad is distinct from old.ad
    and (select auth.uid()) is not null
    and (
      old.dogrulandi
      or exists (
        select 1 from public.dogrulama_basvurulari b
        where b.firma_id = old.id and b.durum = 'beklemede'
      )
    )
  then
    raise exception 'Doğrulanmış ya da başvurusu incelenen firmanın adı değiştirilemez.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.firma_adini_koru() from public, anon, authenticated;

create trigger firmalar_ad_koru before update of ad on public.firmalar
  for each row execute function public.firma_adini_koru();
