-- Firma sayfasından ulaşma: teklif isteği ve doğrudan mesaj.
--
-- Yeni tablo: teklif_istekleri. Hata kodları: 42501 yetki yok ya da firmaya ulaşılamaz,
-- TI001 talep açık değil ya da firma bu türe teklif veremez, TI002 firma talebi göremez,
-- MS001 karşı taraf yanıtlamadan yazılabilecek mesaj sayısı doldu.

-- ---------------------------------------------------------------------------
-- Firmanın teklif verebileceği talep türleri. Boş dizi: firmaya ulaşılamaz (hesap
-- askıda, üretici ya da toptancı değil, yok ya da çağıranın kendi firması).
--
-- security definer gerekçesi: başkasının rolleri ve askısı okunamaz. Neden ulaşılamadığı
-- söylenmez. Roller ile türler src/lib/teklif/kurallar.ts → TEKLIF_VEREN ile aynıdır.
-- ---------------------------------------------------------------------------
create function public.firma_talep_turleri(p_firma_id uuid)
returns public.gonderi_turu[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(t.tur order by t.tur), '{}')
  from public.firmalar f
  join public.profiller p on p.id = f.sahip_id and p.askiya_alinma is null
  join public.kullanici_rolleri r on r.kullanici_id = f.sahip_id
  join (values ('uretici'::public.rol, 'uretim_talebi'::public.gonderi_turu),
               ('toptanci'::public.rol, 'toptan_alim'::public.gonderi_turu)) as t (rol, tur)
    on t.rol = r.rol
  where f.id = p_firma_id and f.sahip_id <> (select auth.uid());
$$;

revoke execute on function public.firma_talep_turleri(uuid) from public, anon;
grant execute on function public.firma_talep_turleri(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- teklif_istekleri: talep sahibi, seçtiği firmadan teklif ister. Yazma yalnızca
-- teklif_iste() ile olur; talebin sahibi ve firmanın sahibi okur.
-- ---------------------------------------------------------------------------
create table public.teklif_istekleri (
  id uuid primary key default gen_random_uuid(),
  gonderi_id uuid not null references public.gonderiler (id) on delete cascade,
  firma_id uuid not null references public.firmalar (id) on delete cascade,
  olusturulma timestamptz not null default now(),
  constraint teklif_istekleri_tekil unique (gonderi_id, firma_id)
);
create index teklif_istekleri_firma_idx on public.teklif_istekleri (firma_id, olusturulma desc);

alter table public.teklif_istekleri enable row level security;
grant select on table public.teklif_istekleri to authenticated;
grant select, insert, update, delete on table public.teklif_istekleri to service_role;

create policy "teklif_istekleri: talep sahibi ve firma okur" on public.teklif_istekleri
  for select to authenticated
  using (
    exists (select 1 from public.gonderiler g
            where g.id = gonderi_id and g.sahip_id = (select auth.uid()))
    or exists (select 1 from public.firmalar f
               where f.id = firma_id and f.sahip_id = (select auth.uid()))
  );

create trigger askida_engelle before insert or update or delete on public.teklif_istekleri
  for each statement execute function public.askida_engelle();
-- Her istek bir firmaya bildirim gönderir.
create trigger teklif_istekleri_sinir before insert on public.teklif_istekleri
  for each row execute function public.yazma_siniri('teklif_istegi', '30', '86400');

create function public.teklif_istegini_bildir()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.bildirimler (kullanici_id, tur, baslik, govde, baglanti)
  select hedef.sahip_id, 'teklif_istegi', g.baslik, coalesce(f.ad, p.ad_soyad), '/gonderi/' || g.id
  from public.gonderiler g
  join public.firmalar hedef on hedef.id = new.firma_id
  join public.profiller p on p.id = g.sahip_id
  left join public.firmalar f on f.sahip_id = g.sahip_id
  where g.id = new.gonderi_id;
  return null;
end;
$$;
create trigger teklif_istekleri_bildir after insert on public.teklif_istekleri
  for each row execute function public.teklif_istegini_bildir();

-- Aynı istek yinelenirse ikinci bildirim gitmez.
-- security definer gerekçesi: tabloya kullanıcının yazma yetkisi yoktur; talebin sahibi
-- olduğu içeride denetlenir.
create function public.teklif_iste(p_gonderi_id uuid, p_firma_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_talep record;
  v_turler public.gonderi_turu[];
begin
  select g.tur, g.durum, g.gorunurluk into v_talep
  from public.gonderiler g
  where g.id = p_gonderi_id and g.sahip_id = (select auth.uid());
  if not found then
    raise exception 'Talep bulunamadı ya da yetki yok.' using errcode = '42501';
  end if;
  v_turler := public.firma_talep_turleri(p_firma_id);
  if cardinality(v_turler) = 0 then
    raise exception 'Firmaya ulaşılamıyor.' using errcode = '42501';
  end if;
  if v_talep.durum <> 'yayinda' or not (v_talep.tur = any (v_turler)) then
    raise exception 'Firma bu talebe teklif veremez.' using errcode = 'TI001';
  end if;
  if v_talep.gorunurluk = 'dogrulanmis' and not exists (
    select 1 from public.firmalar f where f.id = p_firma_id and f.dogrulandi
  ) then
    raise exception 'Firma bu talebi göremez.' using errcode = 'TI002';
  end if;

  if not exists (
    select 1 from public.teklif_istekleri i
    where i.gonderi_id = p_gonderi_id and i.firma_id = p_firma_id
  ) then
    insert into public.teklif_istekleri (gonderi_id, firma_id)
    values (p_gonderi_id, p_firma_id)
    on conflict do nothing;
  end if;
end;
$$;

revoke execute on function public.teklif_iste(uuid, uuid) from public, anon;
grant execute on function public.teklif_iste(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Doğrudan sohbet: teklife bağlı değildir, `firma_id` doludur. Yazan taraf "alıcı",
-- firmanın sahibi "sağlayıcı"dır. Anlaşmaya bağlanmaz; numaralar hep gizlenir.
-- ---------------------------------------------------------------------------
alter table public.sohbetler
  add column firma_id uuid references public.firmalar (id) on delete cascade,
  drop constraint sohbetler_baglam_var,
  add constraint sohbetler_baglam_var check (
    case when firma_id is null then teklif_id is not null or anlasma_id is not null
         else teklif_id is null and anlasma_id is null end);
create unique index sohbetler_dogrudan_tekil on public.sohbetler (alici_id, saglayici_id)
  where firma_id is not null;
create index sohbetler_firma_idx on public.sohbetler (firma_id) where firma_id is not null;

create or replace function public.sohbeti_hazirla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.firma_id is not null then
    new.baslik := 'Doğrudan mesaj';
  else
    if new.teklif_id is null then
      select a.teklif_id into new.teklif_id from public.anlasmalar a where a.id = new.anlasma_id;
    elsif new.anlasma_id is null then
      select a.id into new.anlasma_id from public.anlasmalar a where a.teklif_id = new.teklif_id;
    end if;

    select g.baslik, p.ad into new.baslik, new.parca_ad
    from public.teklifler t
    join public.gonderiler g on g.id = t.gonderi_id
    left join public.gonderi_parcalari p on p.id = t.parca_id
    where t.id = new.teklif_id;
  end if;

  select coalesce(f.ad, p.ad_soyad) into strict new.alici_ad
  from public.profiller p left join public.firmalar f on f.sahip_id = p.id
  where p.id = new.alici_id;
  select coalesce(f.ad, p.ad_soyad) into strict new.saglayici_ad
  from public.profiller p left join public.firmalar f on f.sahip_id = p.id
  where p.id = new.saglayici_id;
  return new;
end;
$$;

-- Günde en fazla 20 yeni firmaya yazılır.
create trigger sohbetler_dogrudan_sinir before insert on public.sohbetler
  for each row when (new.firma_id is not null)
  execute function public.yazma_siniri('firma_sohbeti', '20', '86400');

-- Firmayla doğrudan sohbeti açar ya da var olanı döndürür. Firma sahibi daha önce
-- çağıranın firmasına yazdıysa aynı sohbet sürer.
-- security definer gerekçesi: sohbet_ac() ile aynıdır.
create function public.firma_sohbeti_ac(p_firma_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_sahip uuid;
  v_sohbet uuid;
begin
  select f.sahip_id into v_sahip from public.firmalar f where f.id = p_firma_id;

  select s.id into v_sohbet from public.sohbetler s
  where s.firma_id is not null
    and ((s.alici_id = v_ben and s.saglayici_id = v_sahip)
      or (s.alici_id = v_sahip and s.saglayici_id = v_ben))
  order by s.son_mesaj_zamani desc nulls last, s.id
  limit 1;
  if found then
    return v_sohbet;
  end if;

  if cardinality(public.firma_talep_turleri(p_firma_id)) = 0 or not exists (
    select 1 from public.kullanici_rolleri r where r.kullanici_id = v_ben and r.rol <> 'yonetici'
  ) then
    raise exception 'Firmaya ulaşılamıyor.' using errcode = '42501';
  end if;

  insert into public.sohbetler (firma_id, alici_id, saglayici_id)
  values (p_firma_id, v_ben, v_sahip)
  on conflict do nothing
  returning id into v_sohbet;
  if v_sohbet is null then
    select s.id into strict v_sohbet from public.sohbetler s
    where s.firma_id is not null and s.alici_id = v_ben and s.saglayici_id = v_sahip;
  end if;
  return v_sohbet;
end;
$$;

revoke execute on function public.firma_sohbeti_ac(uuid) from public, anon;
grant execute on function public.firma_sohbeti_ac(uuid) to authenticated;

-- Önceki hali: 20261221000018_denetim.sql. Eklenen: doğrudan sohbette karşı taraf
-- yanıt verene kadar en fazla 5 mesaj (EN_COK_YANITSIZ). Sayım kişi kilidi altındadır.
create or replace function public.mesaji_hazirla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_ilk timestamptz;
  v_sayi integer;
begin
  if char_length(new.icerik) > 2000 then
    raise exception 'new row violates check constraint "mesajlar_icerik_uzunluk"'
      using errcode = '23514', constraint = 'mesajlar_icerik_uzunluk';
  end if;

  if v_ben is not null then
    perform pg_advisory_xact_lock(hashtextextended('mesaj:' || v_ben::text, 0));
    select count(*), min(m.olusturulma) into v_sayi, v_ilk from public.mesajlar m
    where m.gonderen_id = v_ben and m.olusturulma > now() - interval '1 minute';
    if v_sayi >= 30 then
      raise exception 'Dakikalık mesaj sınırı aşıldı.' using errcode = 'PT429',
        detail = greatest(1, ceil(extract(epoch from v_ilk + interval '1 minute' - now())))::text;
    end if;

    -- Tarafı olmayanın yazması burada değil, RLS'te reddedilir.
    if exists (
      select 1 from public.sohbetler s
      where s.id = new.sohbet_id and s.firma_id is not null and v_ben in (s.alici_id, s.saglayici_id)
    ) and not exists (
      select 1 from public.mesajlar m where m.sohbet_id = new.sohbet_id and m.gonderen_id <> v_ben
    ) and (
      select count(*) from public.mesajlar m where m.sohbet_id = new.sohbet_id
    ) >= 5 then
      raise exception 'Karşı taraf yanıtlamadan daha fazla yazılamaz.' using errcode = 'MS001';
    end if;
  end if;

  if not exists (
    select 1 from public.sohbetler s where s.id = new.sohbet_id and s.anlasma_id is not null
  ) then
    new.icerik := public.iletisim_maskele(new.icerik);
  end if;
  return new;
end;
$$;

revoke execute on function public.teklif_istegini_bildir() from public, anon, authenticated;
