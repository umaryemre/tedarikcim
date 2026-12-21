-- Faz 11: yapay zekâ kullanım kaydı ve günlük öneri hakkı.
--
-- Her öneri isteği bir satırdır: işlem, model, token sayıları. Kullanıcının yazdığı
-- metin ve modelin yanıtı saklanmaz. Tabloya yalnızca sunucu (service_role) yazar;
-- kullanıcı kalan hakkını görmek için kendi satırlarını okur.

create table public.ai_kullanimi (
  id uuid primary key default gen_random_uuid(),
  kullanici_id uuid not null references public.profiller (id) on delete cascade,
  islem text not null
    constraint ai_kullanimi_islem_gecerli check (islem in ('talep', 'parca')),
  model text not null
    constraint ai_kullanimi_model_uzunluk check (char_length(model) between 1 and 100),
  durum text not null default 'basladi'
    constraint ai_kullanimi_durum_gecerli check (durum in ('basladi', 'tamam', 'hata', 'iptal')),
  -- Önbelleğe yazılan girdi `girdi_token` içindedir; önbellekten okunan ayrıdır.
  girdi_token integer not null default 0
    constraint ai_kullanimi_girdi_negatif_degil check (girdi_token >= 0),
  onbellek_token integer not null default 0
    constraint ai_kullanimi_onbellek_negatif_degil check (onbellek_token >= 0),
  cikti_token integer not null default 0
    constraint ai_kullanimi_cikti_negatif_degil check (cikti_token >= 0),
  olusturulma timestamptz not null default now()
);

create index ai_kullanimi_kullanici_idx on public.ai_kullanimi (kullanici_id, olusturulma desc);

alter table public.ai_kullanimi enable row level security;
revoke all on table public.ai_kullanimi from anon, authenticated;
grant select, insert, update, delete on table public.ai_kullanimi to service_role;
grant select on table public.ai_kullanimi to authenticated;

create policy "ai_kullanimi: kullanıcı kendi kaydını okur" on public.ai_kullanimi
  for select to authenticated
  using (kullanici_id = (select auth.uid()));

create trigger askida_engelle before insert or update or delete on public.ai_kullanimi
  for each statement execute function public.askida_engelle();

-- Türkiye takvimine göre bugün kullanılan hak. Hiç token harcamadan hata alan istek
-- (servis kapalı) sayılmaz. security definer değildir: RLS altında başkasının
-- kaydı sayılamaz.
create function public.ai_kullanilan_hak(p_kullanici_id uuid)
returns integer
language sql
stable
set search_path = ''
as $$
  select count(*)::integer
  from public.ai_kullanimi k
  where k.kullanici_id = p_kullanici_id
    and k.olusturulma >=
      date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'
    and (k.durum <> 'hata' or k.girdi_token + k.onbellek_token + k.cikti_token > 0);
$$;

-- Hak kaldıysa kullanım kaydını açar ve kimliğini döner; kalmadıysa null döner.
-- Aynı kullanıcının eşzamanlı istekleri sıraya girer, kota aşılamaz.
create function public.ai_hakki_al(
  p_kullanici_id uuid, p_islem text, p_model text, p_kota integer
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('ai:' || p_kullanici_id::text, 0));
  if public.ai_kullanilan_hak(p_kullanici_id) >= p_kota then
    return null;
  end if;
  insert into public.ai_kullanimi (kullanici_id, islem, model)
  values (p_kullanici_id, p_islem, p_model)
  returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function
  public.ai_kullanilan_hak(uuid), public.ai_hakki_al(uuid, text, text, integer)
from public, anon, authenticated;
grant execute on function public.ai_kullanilan_hak(uuid) to authenticated, service_role;
grant execute on function public.ai_hakki_al(uuid, text, text, integer) to service_role;
