-- Faz 8: Mesajlaşma ve bildirim. Teklif başına tek sohbet, kayıttan önce numara
-- gizleme, tetikleyiciyle yazılan bildirimler, canlı yayın.
--
-- Yeni tablo yoktur.

-- ---------------------------------------------------------------------------
-- Telefon ve IBAN gizleme.
--
-- Kalıplar src/lib/mesaj/maskeleme.ts ile aynıdır; yetki testi ikisini aynı
-- metinlerle karşılaştırır. Biri değişirse öteki de değişir.
-- ---------------------------------------------------------------------------
create function public.iletisim_maskele(p_metin text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  c_ayrac constant text :=
    '[ \t\n\r\f\v\u00a0\u2000-\u200d\u202f\u2060\u3000\ufeff().\/_\u2010-\u2015-]';
  a constant text := c_ayrac || '{0,3}';
  a1 constant text := c_ayrac || '{1,3}';
  c_cep constant text := '5(?:0[1-9]|[1-6][0-9])';
  c_alan constant text := '(?:[234][1-8][2468]|3[78]0|850)';
  c_ayrik_kod constant text :=
    '(?:5' || a || '(?:0' || a || '[1-9]|[1-6]' || a || '[0-9])'
    || '|[234]' || a || '[1-8]' || a || '[2468]'
    || '|3' || a || '[78]' || a || '0'
    || '|8' || a || '5' || a || '0)';
  c_gruplu constant text := '[1-9][0-9]{2}' || a || '[0-9]{2}' || a || '[0-9]{2}';
  c_tarih_degil constant text :=
    '(?!0[0-9][.\/-](?:0?[1-9]|1[0-2])[.\/-][0-9]{2,4}(?![0-9]))';
  c_bitti constant text := '(?![0-9])';
  c_iban constant text :=
    '[Tt][Rr]:?(?:' || a || '[0-9]){24}' || c_bitti
    || '|(?<![0-9])[0-9]{24}' || c_bitti
    || '|(?<![0-9])[0-9]{2}(?:' || a1 || '[0-9]{4}){5}' || a1 || '[0-9]{2}' || c_bitti;
  c_telefon constant text :=
    -- Ülke koduyla: +90, 0090; ardından sıfır da yazılabilir.
    '(?:\+|(?<![0-9])00)' || a || '9' || a || '0' || a || '(?:0' || a || ')?' || c_ayrik_kod
      || '(?:' || a || '[0-9]){7}' || c_bitti
    -- Sıfırla başlayan.
    || '|(?<![0-9])\(?' || c_tarih_degil || '0' || a || c_ayrik_kod
      || '(?:' || a || '[0-9]){7}' || c_bitti
    -- Artısız ülke kodu.
    || '|(?<![0-9])90' || a || '(?:' || c_cep || '|' || c_alan || ')(?:[0-9]{7}|' || a || c_gruplu || ')'
      || c_bitti
    -- Sıfırsız cep: bitişik, gruplu ya da rakam rakam.
    || '|(?<![0-9])(?<![0-9][.,])\(?' || c_cep || '(?:[0-9]{7}|' || a || c_gruplu || ')' || c_bitti
    || '|(?<![0-9])(?<![0-9][.,])5(?:' || a1 || '[0-9]){9}' || c_bitti
    -- Sıfırsız sabit hat yalnızca gruplu yazılırsa.
    || '|(?<![0-9])(?<![0-9][.,])\(?' || c_alan || a1 || c_gruplu || c_bitti;
begin
  return regexp_replace(
    regexp_replace(p_metin, c_iban, '[gizlendi]', 'g'), c_telefon, '[gizlendi]', 'g');
end;
$$;

revoke execute on function public.iletisim_maskele(text) from public, anon, authenticated;
grant execute on function public.iletisim_maskele(text) to service_role;

-- ---------------------------------------------------------------------------
-- sohbetler: bir teklifin tek sohbeti vardır; teklif kabul edilince aynı sohbet
-- anlaşmaya bağlanır ve sürer. Karşı tarafın adı ve ilan başlığı RLS yüzünden
-- okunamayabildiği için sohbet açılırken kopyalanır (bkz. Faz 7, anlasmalar).
-- ---------------------------------------------------------------------------
alter table public.sohbetler
  add column baslik text not null default '',
  add column parca_ad text,
  add column alici_ad text not null default '',
  add column saglayici_ad text not null default '',
  -- Boşsa henüz mesaj yazılmamıştır; listede görünmez.
  add column son_mesaj_zamani timestamptz;

create function public.sohbeti_hazirla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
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

  select coalesce(f.ad, p.ad_soyad) into strict new.alici_ad
  from public.profiller p left join public.firmalar f on f.sahip_id = p.id
  where p.id = new.alici_id;
  select coalesce(f.ad, p.ad_soyad) into strict new.saglayici_ad
  from public.profiller p left join public.firmalar f on f.sahip_id = p.id
  where p.id = new.saglayici_id;
  return new;
end;
$$;

create trigger sohbetler_hazirla before insert on public.sohbetler
  for each row execute function public.sohbeti_hazirla();

-- Teklif kabul edilince açık sohbet anlaşmaya bağlanır; numara gizleme biter.
create function public.sohbeti_anlasmaya_bagla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.sohbetler set anlasma_id = new.id
  where teklif_id = new.teklif_id and anlasma_id is null;
  return null;
end;
$$;

create trigger anlasmalar_sohbet_bagla after insert on public.anlasmalar
  for each row execute function public.sohbeti_anlasmaya_bagla();

drop index public.sohbetler_alici_idx;
drop index public.sohbetler_saglayici_idx;
create index sohbetler_alici_idx on public.sohbetler (alici_id, son_mesaj_zamani desc, id desc);
create index sohbetler_saglayici_idx on public.sohbetler (saglayici_id, son_mesaj_zamani desc, id desc);

-- ---------------------------------------------------------------------------
-- Teklifin sohbetini açar ya da var olanı döndürür.
--
-- security definer gerekçesi: sohbetler tablosuna kullanıcının yazma yetkisi
-- yoktur; taraf olduğu içeride denetlenir. Teklif satırı kilitlenir: aynı anda
-- süren kabul işlemi bitmeden sohbet açılıp anlaşmasız kalmaz. Hata kodları:
-- 42501 yetki yok, SH001 teklif kapanmış ve daha önce sohbet açılmamış.
-- ---------------------------------------------------------------------------
create function public.sohbet_ac(p_teklif_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_teklif record;
  v_sohbet uuid;
begin
  select t.durum, t.veren_id, g.sahip_id into v_teklif
  from public.teklifler t
  join public.gonderiler g on g.id = t.gonderi_id
  where t.id = p_teklif_id and v_ben in (t.veren_id, g.sahip_id)
  for share of t;
  if not found then
    raise exception 'Teklif bulunamadı ya da yetki yok.' using errcode = '42501';
  end if;

  select s.id into v_sohbet from public.sohbetler s where s.teklif_id = p_teklif_id;
  if found then
    return v_sohbet;
  end if;
  if v_teklif.durum not in ('beklemede', 'kabul') then
    raise exception 'Kapanmış teklif için sohbet açılamaz.' using errcode = 'SH001';
  end if;

  insert into public.sohbetler (teklif_id, alici_id, saglayici_id)
  values (p_teklif_id, v_teklif.sahip_id, v_teklif.veren_id)
  on conflict do nothing
  returning id into v_sohbet;
  if v_sohbet is null then
    select s.id into strict v_sohbet from public.sohbetler s where s.teklif_id = p_teklif_id;
  end if;
  return v_sohbet;
end;
$$;

revoke execute on function public.sohbet_ac(uuid) from public, anon;
grant execute on function public.sohbet_ac(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- mesajlar
--
-- Kimliği gönderen üretir: bağlantı koptuğu için yeniden gönderilen mesaj aynı
-- kimlikle gelir ve ikinci kez yazılmaz.
-- ---------------------------------------------------------------------------
grant insert (id) on table public.mesajlar to authenticated;

drop index public.mesajlar_sohbet_idx;
drop index public.mesajlar_gonderen_idx;
create index mesajlar_sohbet_idx on public.mesajlar (sohbet_id, olusturulma desc, id desc);
create index mesajlar_gonderen_idx on public.mesajlar (gonderen_id, olusturulma desc);
create index mesajlar_okunmamis_idx on public.mesajlar (sohbet_id) where not okundu;

-- Kayıttan önce: anlaşma yoksa numaralar gizlenir, dakikada en fazla 30 mesaj.
-- Sunucu işlemi de ikisini uygular; burası API'ye doğrudan yazanı durdurur. Kilit,
-- eşzamanlı isteklerin sınırı birlikte aşmasını önler. security definer gerekçesi:
-- gizleme işlevi istemciye kapalıdır. Yetkiyi RLS denetler.
create function public.mesaji_hazirla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.sohbetler s where s.id = new.sohbet_id and s.anlasma_id is not null
  ) then
    new.icerik := public.iletisim_maskele(new.icerik);
  end if;

  if (select auth.uid()) is not null then
    perform pg_advisory_xact_lock(hashtextextended('mesaj:' || (select auth.uid())::text, 0));
    if (
      select count(*) from public.mesajlar m
      where m.gonderen_id = (select auth.uid()) and m.olusturulma > now() - interval '1 minute'
    ) >= 30 then
      raise exception 'Dakikalık mesaj sınırı aşıldı.' using errcode = 'PT429';
    end if;
  end if;
  return new;
end;
$$;

create trigger mesajlar_hazirla before insert on public.mesajlar
  for each row execute function public.mesaji_hazirla();

-- ---------------------------------------------------------------------------
-- Bildirimler
--
-- Hepsi, kendilerini doğuran kayıtla aynı işlemde tetikleyiciyle yazılır. `tur`
-- ekrandaki metni belirler (src/lib/bildirim/metin.ts); `baslik` ilgili kaydın
-- adı, `govde` ayrıntıdır. security definer gerekçesi: bildirimler tablosuna
-- kullanıcının yazma yetkisi yoktur.
-- ---------------------------------------------------------------------------

-- Okunmamış mesajlar için sohbet başına tek bildirim tutulur; yenisi onu öne alır.
create unique index bildirimler_mesaj_tekil on public.bildirimler (kullanici_id, baglanti)
  where tur = 'yeni_mesaj' and not okundu;

create function public.mesaj_bildir()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sohbet public.sohbetler;
begin
  update public.sohbetler s
  set son_mesaj_zamani = greatest(s.son_mesaj_zamani, new.olusturulma)
  where s.id = new.sohbet_id
  returning s.* into v_sohbet;

  insert into public.bildirimler as b (kullanici_id, tur, baslik, govde, baglanti)
  values (
    case when new.gonderen_id = v_sohbet.alici_id then v_sohbet.saglayici_id else v_sohbet.alici_id end,
    'yeni_mesaj',
    v_sohbet.baslik,
    case when new.gonderen_id = v_sohbet.alici_id then v_sohbet.alici_ad else v_sohbet.saglayici_ad end,
    '/mesajlar/' || v_sohbet.id
  )
  on conflict (kullanici_id, baglanti) where tur = 'yeni_mesaj' and not okundu
  do update set olusturulma = excluded.olusturulma;
  return null;
end;
$$;

create trigger mesajlar_bildir after insert on public.mesajlar
  for each row execute function public.mesaj_bildir();

-- Yeni teklif ilan sahibine, ret teklifi verene. Kabul, anlaşma olayından gelir.
create function public.teklif_bildir()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.bildirimler (kullanici_id, tur, baslik, govde, baglanti)
    select g.sahip_id, 'yeni_teklif', g.baslik, coalesce(f.ad, p.ad_soyad),
           '/gonderi/' || g.id || '/teklifler'
    from public.gonderiler g
    join public.profiller p on p.id = new.veren_id
    left join public.firmalar f on f.sahip_id = new.veren_id
    where g.id = new.gonderi_id;
  else
    insert into public.bildirimler (kullanici_id, tur, baslik, govde, baglanti)
    select new.veren_id, 'teklif_ret', g.baslik, new.ret_nedeni, '/tekliflerim?teklif=' || new.id
    from public.gonderiler g
    where g.id = new.gonderi_id;
  end if;
  return null;
end;
$$;

create trigger teklifler_bildir after insert on public.teklifler
  for each row when (new.durum = 'beklemede') execute function public.teklif_bildir();
create trigger teklifler_ret_bildir after update of durum on public.teklifler
  for each row when (new.durum = 'ret' and old.durum is distinct from new.durum)
  execute function public.teklif_bildir();

-- Durum değişikliği, onu yapmayan tarafa (yapan taraf değilse ikisine) bildirilir.
create function public.anlasma_olayini_bildir()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.bildirimler (kullanici_id, tur, baslik, govde, baglanti)
  select taraf.id,
    case
      when new.onceki_durum is null then 'teklif_kabul'
      when new.onceki_durum = 'kapora_gonderildi' and new.yeni_durum = 'anlasildi' then 'kapora_ulasmadi'
      when new.onceki_durum = 'numune_gonderildi' and new.yeni_durum = 'kapora_onaylandi' then 'numune_duzeltme'
      else new.yeni_durum::text
    end,
    a.baslik, left(new.aciklama, 500), '/anlasmalar/' || a.id
  from public.anlasmalar a
  cross join lateral (values (a.alici_id), (a.saglayici_id)) as taraf (id)
  where a.id = new.anlasma_id and taraf.id is distinct from new.yapan_id;
  return null;
end;
$$;

create trigger anlasma_olaylari_bildir after insert on public.anlasma_olaylari
  for each row execute function public.anlasma_olayini_bildir();

revoke execute on function
  public.sohbeti_hazirla(), public.sohbeti_anlasmaya_bagla(), public.mesaji_hazirla(),
  public.mesaj_bildir(), public.teklif_bildir(), public.anlasma_olayini_bildir()
from public, anon, authenticated;

drop index public.bildirimler_kullanici_idx;
create index bildirimler_kullanici_idx on public.bildirimler (kullanici_id, olusturulma desc, id desc);

-- ---------------------------------------------------------------------------
-- Canlı yayın. Realtime her satırı, dinleyenin okuma kuralından (RLS) geçirerek
-- gönderir: sohbetin tarafı olmayan kanala bağlansa da mesaj almaz.
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.mesajlar, public.bildirimler;
