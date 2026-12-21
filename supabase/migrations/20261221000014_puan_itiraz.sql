-- Faz 9: Puanlama ve itiraz. Ölçütlü ve karşılıklı gizli puan, firmada saklanan
-- ortalamalar, ekli itiraz, yanıt, yöneticinin gerekçeli kararı, kayda geçen
-- yazışma erişimi.
--
-- Yeni tablo yoktur. Yeni depo: itiraz-ekleri (özel).

create extension if not exists pg_cron with schema pg_catalog;

-- ---------------------------------------------------------------------------
-- anlasmalar: puan verme süresinin sonu
--
-- Sipariş tamamlanınca tetikleyici yazar. Süre dolunca yeni puan alınmaz ve gizli
-- kalan puan açılır; böylece karşı tarafın puanını görüp puan vermek mümkün olmaz.
-- 14 gün, src/lib/puan/kurallar.ts içindeki PUAN_SURESI_GUN ile aynıdır.
-- ---------------------------------------------------------------------------
alter table public.anlasmalar add column puan_bitis timestamptz;

update public.anlasmalar a
set puan_bitis = coalesce(
  (select max(o.olusturulma) from public.anlasma_olaylari o
   where o.anlasma_id = a.id and o.yeni_durum = 'tamamlandi'),
  a.guncellenme) + interval '14 days'
where a.durum = 'tamamlandi';

create function public.puan_suresini_yaz()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.durum <> 'tamamlandi' then
    new.puan_bitis := null;
  elsif tg_op = 'INSERT' or old.durum <> 'tamamlandi' then
    new.puan_bitis := now() + interval '14 days';
  end if;
  return new;
end;
$$;

create trigger anlasmalar_puan_suresi before insert or update of durum on public.anlasmalar
  for each row execute function public.puan_suresini_yaz();

-- ---------------------------------------------------------------------------
-- puanlar: ölçütler ve gizlilik
--
-- puan, ölçütlerin ortalamasıdır; tetikleyici hesaplar. Ölçüt verilmeden yazılan
-- puan her ölçüte aynı değerle işlenir. puanlayan_sifati yazılır, çünkü kimin kiminle
-- çalıştığı ticari bilgidir: profilde ad değil "Alıcı" ya da "Üretici" görünür.
-- ---------------------------------------------------------------------------
drop trigger puanlar_firma_guncelle on public.puanlar;
drop function public.firma_puanini_guncelle();

alter table public.puanlar
  alter column puan type numeric(3, 2),
  -- Varsayılan değer yalnızca eklerken yazılmasın diyedir; tetikleyici her zaman ezer.
  add column puanlayan_sifati public.rol not null default 'alici',
  add column kalite smallint constraint puanlar_kalite_aralik check (kalite between 1 and 5),
  add column zamaninda_teslim smallint
    constraint puanlar_teslim_aralik check (zamaninda_teslim between 1 and 5),
  add column iletisim smallint constraint puanlar_iletisim_aralik check (iletisim between 1 and 5),
  add column odeme smallint constraint puanlar_odeme_aralik check (odeme between 1 and 5),
  add column acik boolean not null default false;

update public.puanlar p
set puanlayan_sifati = case
      when p.puanlayan_id = a.alici_id then 'alici'
      when a.tur = 'toptan_alim' then 'toptanci'
      else 'uretici' end::public.rol,
    kalite = case when p.puanlayan_id = a.alici_id then p.puan end,
    zamaninda_teslim = case when p.puanlayan_id = a.alici_id then p.puan end,
    odeme = case when p.puanlayan_id <> a.alici_id then p.puan end,
    iletisim = p.puan,
    acik = coalesce(a.puan_bitis <= now(), true) or exists (
      select 1 from public.puanlar d where d.anlasma_id = p.anlasma_id and d.id <> p.id)
from public.anlasmalar a
where a.id = p.anlasma_id;

alter table public.puanlar
  add constraint puanlar_olcutler_tutarli check (
    iletisim is not null and case when puanlayan_sifati = 'alici'
      then kalite is not null and zamaninda_teslim is not null and odeme is null
      else odeme is not null and kalite is null and zamaninda_teslim is null
    end
  );

drop index public.puanlar_puanlanan_idx;
create index puanlar_puanlanan_idx on public.puanlar (puanlanan_id, acik, olusturulma desc, id desc);
create index puanlar_gizli_idx on public.puanlar (anlasma_id) where not acik;

-- ---------------------------------------------------------------------------
-- Firmada saklanan ortalamalar ve tamamlanan iş sayısı
-- ---------------------------------------------------------------------------
alter table public.firmalar
  add column kalite_ortalamasi numeric(3, 2),
  add column teslim_ortalamasi numeric(3, 2),
  add column iletisim_ortalamasi numeric(3, 2),
  add column odeme_ortalamasi numeric(3, 2);

-- Verilen kişilerin firmalarını baştan hesaplar. Firma satırları önce, hep aynı
-- sırada kilitlenir: eşzamanlı iki puan birbirinin sonucunu ezmez.
create function public.firma_istatistigini_yenile(p_sahipler uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.firmalar f
  where f.sahip_id = any (p_sahipler)
  order by f.sahip_id
  for no key update;

  update public.firmalar f
  set puan_sayisi = p.adet,
      puan_ortalamasi = coalesce(p.genel, 0),
      kalite_ortalamasi = p.kalite,
      teslim_ortalamasi = p.teslim,
      iletisim_ortalamasi = p.iletisim,
      odeme_ortalamasi = p.odeme,
      tamamlanan_is_sayisi = (
        select count(*) from public.anlasmalar a
        where a.durum = 'tamamlandi' and s.id in (a.alici_id, a.saglayici_id)
      )
  from (select distinct unnest(p_sahipler) as id) s
  cross join lateral (
    select count(*)::integer as adet,
           round(avg(x.puan), 2) as genel,
           round(avg(x.kalite), 2) as kalite,
           round(avg(x.zamaninda_teslim), 2) as teslim,
           round(avg(x.iletisim), 2) as iletisim,
           round(avg(x.odeme), 2) as odeme
    from public.puanlar x
    where x.puanlanan_id = s.id and x.acik
  ) p
  where f.sahip_id = s.id;
end;
$$;

-- Tamamlanan iş sayısı. security definer gerekçesi (buradaki bütün
-- tetikleyicilerde): firmalar ve puanlar sütunlarına kullanıcının yazma yetkisi yoktur.
create function public.anlasma_istatistigini_yenile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.firma_istatistigini_yenile(array[
    coalesce(new.alici_id, old.alici_id), coalesce(new.saglayici_id, old.saglayici_id)]);
  return null;
end;
$$;

create trigger anlasmalar_istatistik_ekle after insert on public.anlasmalar
  for each row when (new.durum = 'tamamlandi')
  execute function public.anlasma_istatistigini_yenile();
create trigger anlasmalar_istatistik_guncelle after update of durum on public.anlasmalar
  for each row when ((new.durum = 'tamamlandi') <> (old.durum = 'tamamlandi'))
  execute function public.anlasma_istatistigini_yenile();
create trigger anlasmalar_istatistik_sil after delete on public.anlasmalar
  for each row when (old.durum = 'tamamlandi')
  execute function public.anlasma_istatistigini_yenile();

-- Firmasını sonradan ekleyenin önceki işleri ve puanları da sayılır.
create function public.yeni_firma_istatistigi()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.firma_istatistigini_yenile(array[new.sahip_id]);
  return null;
end;
$$;

create trigger firmalar_istatistik after insert on public.firmalar
  for each row execute function public.yeni_firma_istatistigi();

-- ---------------------------------------------------------------------------
-- Puan verme. Anlaşma satırı kilitlenir: iki taraf aynı anda puanlarsa ikincisi
-- birincisini görür ve ikisi birlikte açılır. Hata kodları: 42501 yetki yok ya da
-- sipariş tamamlanmamış, PU001 süre dolmuş.
-- ---------------------------------------------------------------------------
create function public.puani_hazirla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_anlasma public.anlasmalar;
begin
  select a.* into v_anlasma from public.anlasmalar a where a.id = new.anlasma_id for update;
  if not found
     or v_anlasma.durum <> 'tamamlandi'
     or (v_ben is not null and new.puanlayan_id is distinct from v_ben)
     or not coalesce(
       (new.puanlayan_id = v_anlasma.alici_id and new.puanlanan_id = v_anlasma.saglayici_id)
       or (new.puanlayan_id = v_anlasma.saglayici_id and new.puanlanan_id = v_anlasma.alici_id),
       false)
  then
    raise exception 'Bu anlaşmaya puan verilemez.' using errcode = '42501';
  end if;
  if v_anlasma.puan_bitis <= now() then
    raise exception 'Puan verme süresi doldu.' using errcode = 'PU001';
  end if;

  new.iletisim := coalesce(new.iletisim, new.puan);
  if new.puanlayan_id = v_anlasma.alici_id then
    new.puanlayan_sifati := 'alici';
    new.kalite := coalesce(new.kalite, new.puan);
    new.zamaninda_teslim := coalesce(new.zamaninda_teslim, new.puan);
    new.puan := round((new.kalite + new.zamaninda_teslim + new.iletisim) / 3.0, 2);
  else
    new.puanlayan_sifati := case when v_anlasma.tur = 'toptan_alim' then 'toptanci' else 'uretici' end;
    new.odeme := coalesce(new.odeme, new.puan);
    new.puan := round((new.odeme + new.iletisim) / 2.0, 2);
  end if;

  -- Yorum herkese açıktır; içindeki telefon ve IBAN gizlenir.
  new.yorum := public.iletisim_maskele(nullif(btrim(new.yorum, E' \t\r\n'), ''));
  -- Her puan kapalı eklenir. Burada açılsaydı, reddedilen bir eklemenin hata kodundan
  -- karşı tarafın puan verip vermediği anlaşılırdı.
  new.acik := false;
  return new;
end;
$$;

create trigger puanlar_hazirla before insert on public.puanlar
  for each row execute function public.puani_hazirla();

create function public.puanlari_ac()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.firma_istatistigini_yenile(array[old.puanlanan_id]);
    return null;
  end if;
  if not exists (
    select 1 from public.puanlar p
    where p.anlasma_id = new.anlasma_id and p.puanlayan_id = new.puanlanan_id
  ) then
    return null;
  end if;
  update public.puanlar p set acik = true
  where p.anlasma_id = new.anlasma_id and not p.acik;
  perform public.firma_istatistigini_yenile(array[new.puanlayan_id, new.puanlanan_id]);
  return null;
end;
$$;

create trigger puanlar_ac after insert on public.puanlar
  for each row execute function public.puanlari_ac();
create trigger puanlar_sil after delete on public.puanlar
  for each row when (old.acik) execute function public.puanlari_ac();

-- Süresi dolan tek taraflı puanları açar; aşağıdaki zamanlanmış iş çağırır.
-- Görünürlük ve ortalama aynı işlemde değişir. Açılan puan sayısını döndürür.
create function public.suresi_dolan_puanlari_ac()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sahipler uuid[];
begin
  with acilan as (
    update public.puanlar p set acik = true
    from public.anlasmalar a
    where a.id = p.anlasma_id and not p.acik and a.puan_bitis <= now()
    returning p.puanlanan_id
  )
  select array_agg(puanlanan_id) into v_sahipler from acilan;
  if v_sahipler is null then
    return 0;
  end if;
  perform public.firma_istatistigini_yenile(v_sahipler);
  return cardinality(v_sahipler);
end;
$$;

select cron.schedule(
  'suresi-dolan-puanlari-ac', '*/10 * * * *', 'select public.suresi_dolan_puanlari_ac()');

-- Tarafların kendi anlaşmasındaki puanlar: kendi verdiği her zaman, karşı tarafınki
-- açıldıysa. security definer gerekçesi: anlasma_id ve puanlayan_id sütunları
-- istemciye kapalıdır; taraf olduğu içeride denetlenir.
create function public.anlasma_puanlari(p_anlasma_id uuid)
returns table (
  benim boolean,
  puanlayan_sifati public.rol,
  puan numeric,
  kalite smallint,
  zamaninda_teslim smallint,
  iletisim smallint,
  odeme smallint,
  yorum text,
  acik boolean,
  olusturulma timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.puanlayan_id = (select auth.uid()), p.puanlayan_sifati, p.puan, p.kalite,
         p.zamaninda_teslim, p.iletisim, p.odeme, p.yorum, p.acik, p.olusturulma
  from public.puanlar p
  where p.anlasma_id = p_anlasma_id
    and (select auth.uid()) in (p.puanlayan_id, p.puanlanan_id)
    and (p.acik or p.puanlayan_id = (select auth.uid()));
$$;

-- Kimin puanladığı ve hangi anlaşma olduğu istemciye verilmez.
drop policy "puanlar: herkes okur" on public.puanlar;
revoke select on table public.puanlar from anon, authenticated;
grant select (id, puanlanan_id, puanlayan_sifati, puan, kalite, zamaninda_teslim, iletisim, odeme,
              yorum, acik, olusturulma)
  on table public.puanlar to anon, authenticated;
grant insert (kalite, zamaninda_teslim, iletisim, odeme) on table public.puanlar to authenticated;

create policy "puanlar: açılan puanı herkes okur" on public.puanlar
  for select to anon, authenticated using (acik);

-- Var olan veri için.
select public.firma_istatistigini_yenile(array(select f.sahip_id from public.firmalar f));

-- ---------------------------------------------------------------------------
-- itirazlar: neden, ekler, sonuç
-- ---------------------------------------------------------------------------
create type public.itiraz_nedeni as enum
  ('kapora', 'gecikme', 'kalite', 'eksik_teslim', 'iletisim', 'diger');
create type public.itiraz_sonucu as enum ('surdur', 'iptal', 'tamamlandi');

alter table public.itirazlar
  add column neden public.itiraz_nedeni not null default 'diger',
  add column ek_yolu text,
  add column yanit_ek_yolu text,
  add column yanit_zamani timestamptz,
  add column sonuc public.itiraz_sonucu;

-- Yönetici listeleri: bekleyenler eskiden yeniye, karara bağlananlar yeniden eskiye.
drop index public.itirazlar_durum_idx;
create index itirazlar_bekleyen_idx on public.itirazlar (olusturulma, id)
  where olay_id is not null and durum <> 'karara_baglandi';
create index itirazlar_kararli_idx on public.itirazlar (karar_zamani desc, id desc)
  where olay_id is not null and durum = 'karara_baglandi';

-- Yanıt bir kez yazılır, karar bir kez verilir. Siparişi durduran itirazda
-- ikisi de yalnızca itiraz_yanitla() ve itiraz_karar_ver() ile yazılır: tabloya doğrudan
-- yazılan karar siparişi itirazda bırakır, boş yanıt da tek yanıt hakkını tüketirdi.
create or replace function public.itiraz_guncellemesini_denetle()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
begin
  if new.acan_id <> old.acan_id or new.anlasma_id <> old.anlasma_id
     or new.gerekce <> old.gerekce then
    raise exception 'İtirazın gerekçesi ve tarafları değiştirilemez.' using errcode = '42501';
  end if;

  if new.karar is distinct from old.karar
     or new.sonuc is distinct from old.sonuc
     or new.durum is distinct from old.durum
     -- Kararı verenin hesabı silinince alan boşalır; başka değişiklik karar sayılır.
     or (new.karar_veren_id is not null and new.karar_veren_id is distinct from old.karar_veren_id)
  then
    if not (select public.yonetici_mi())
       or (old.olay_id is not null and current_user in ('authenticated', 'anon')) then
      raise exception 'Karar yalnızca yönetici tarafından verilir.' using errcode = '42501';
    end if;
    if old.durum = 'karara_baglandi' then
      raise exception 'Verilmiş karar değiştirilemez.' using errcode = '42501';
    end if;
    new.durum := 'karara_baglandi';
    new.karar_veren_id := v_ben;
    new.karar_zamani := now();
  end if;

  if new.yanit is distinct from old.yanit then
    if old.olay_id is not null and current_user in ('authenticated', 'anon') then
      raise exception 'Yanıt itiraz_yanitla() ile verilir.' using errcode = '42501';
    end if;
    if old.durum <> 'acik' or old.yanit is not null then
      raise exception 'İtiraz zaten yanıtlanmış ya da karara bağlanmış.' using errcode = '42501';
    end if;
    if v_ben is not null and (v_ben = old.acan_id or not exists (
      select 1 from public.anlasmalar a
      where a.id = old.anlasma_id and v_ben in (a.alici_id, a.saglayici_id)
    )) then
      raise exception 'İtirazı yalnızca karşı taraf yanıtlar.' using errcode = '42501';
    end if;
    new.durum := 'yanitlandi';
    new.yanit_zamani := now();
  end if;
  return new;
end;
$$;

-- Ek dosya, yükleyenin bu anlaşmaya ait klasöründe olmalı ve önceden yüklenmiş olmalıdır:
-- olmayan dosyanın yolu kabul edilseydi kanıt karardan sonra da yüklenebilirdi.
create function public.itiraz_eki_denetle(p_yol text, p_yukleyen uuid, p_anlasma_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if p_yol is not null and (
    p_yol !~ ('^' || p_yukleyen || '/' || p_anlasma_id || '/[0-9a-f-]{36}\.(pdf|jpg|png)$')
    or not exists (
      select 1 from storage.objects o where o.bucket_id = 'itiraz-ekleri' and o.name = p_yol
    )
  ) then
    raise exception 'Ek dosya yüklenmemiş ya da bu anlaşmanın klasöründe değil.' using errcode = '42501';
  end if;
end;
$$;

-- Tarafın itirazı: siparişi durdurur, nedenini ve ekini yazar. Yetki, sıra, sürüm ve
-- gerekçe anlasma_gecir içinde denetlenir (hata kodları oradadır).
-- security definer gerekçesi: anlasma_ilerlet ile aynıdır.
create function public.itiraz_ac(
  p_anlasma_id uuid,
  p_surum timestamptz,
  p_neden public.itiraz_nedeni,
  p_aciklama text,
  p_ek_yolu text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_olay uuid;
begin
  v_olay := public.anlasma_gecir(p_anlasma_id, 'itirazda', p_surum, p_aciklama);
  perform public.itiraz_eki_denetle(p_ek_yolu, (select auth.uid()), p_anlasma_id);
  update public.itirazlar i set neden = p_neden, ek_yolu = p_ek_yolu where i.olay_id = v_olay;
end;
$$;

-- Karşı tarafın tek yanıtı; itirazı açana bildirilir. Hata kodları: 42501 yetki
-- yok, IT001 itiraz zaten yanıtlanmış ya da karara bağlanmış, AN003 yanıt kısa.
create function public.itiraz_yanitla(p_itiraz_id uuid, p_yanit text, p_ek_yolu text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_itiraz public.itirazlar;
  v_yanit text := nullif(btrim(p_yanit, E' \t\r\n'), '');
begin
  select i.* into v_itiraz
  from public.itirazlar i
  join public.anlasmalar a on a.id = i.anlasma_id
  where i.id = p_itiraz_id and i.olay_id is not null
    and i.acan_id <> v_ben and v_ben in (a.alici_id, a.saglayici_id)
  for update of i;
  if not found then
    raise exception 'İtiraz bulunamadı ya da yetki yok.' using errcode = '42501';
  end if;
  if v_itiraz.durum <> 'acik' then
    raise exception 'İtiraz zaten yanıtlanmış ya da karara bağlanmış.' using errcode = 'IT001';
  end if;
  if char_length(coalesce(v_yanit, '')) < 10 then
    raise exception 'Yanıt kısa.' using errcode = 'AN003';
  end if;
  perform public.itiraz_eki_denetle(p_ek_yolu, v_ben, v_itiraz.anlasma_id);

  update public.itirazlar i set yanit = v_yanit, yanit_ek_yolu = p_ek_yolu where i.id = p_itiraz_id;
end;
$$;

-- Yönetici kararı: siparişi itirazdan çıkarır, gerekçeyi ve olayı yazar. Bildirim
-- olaydan gelir (iki tarafa). Hata kodları: 42501 yetki yok ya da yönetici
-- anlaşmanın tarafı, IT001 karar zaten verilmiş, AN003 gerekçe kısa.
-- security definer gerekçesi: anlaşma durumuna ve olaylara kimsenin yazma yetkisi yoktur.
create function public.itiraz_karar_ver(
  p_itiraz_id uuid,
  p_sonuc public.itiraz_sonucu,
  p_gerekce text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_anlasma public.anlasmalar;
  v_itiraz public.itirazlar;
  v_gerekce text := nullif(btrim(p_gerekce, E' \t\r\n'), '');
  v_yeni public.anlasma_durumu;
begin
  if not (select public.yonetici_mi()) then
    raise exception 'Kararı yalnızca yönetici verir.' using errcode = '42501';
  end if;

  -- Kilit sırası anlasma_gecir ile aynıdır: önce anlaşma, sonra itiraz.
  select a.* into v_anlasma
  from public.anlasmalar a
  where a.id = (select i.anlasma_id from public.itirazlar i
                where i.id = p_itiraz_id and i.olay_id is not null)
  for update;
  if not found or v_ben in (v_anlasma.alici_id, v_anlasma.saglayici_id) then
    raise exception 'İtiraz bulunamadı ya da yetki yok.' using errcode = '42501';
  end if;
  select i.* into strict v_itiraz from public.itirazlar i where i.id = p_itiraz_id for update;
  if v_itiraz.durum = 'karara_baglandi' or v_anlasma.durum <> 'itirazda' then
    raise exception 'İtiraz zaten karara bağlanmış.' using errcode = 'IT001';
  end if;
  if char_length(coalesce(v_gerekce, '')) < 10 then
    raise exception 'Gerekçe gerekli.' using errcode = 'AN003';
  end if;

  -- "Sürdür", siparişi itirazdan önceki adıma döndürür.
  v_yeni := case p_sonuc
    when 'iptal' then 'iptal'::public.anlasma_durumu
    when 'tamamlandi' then 'tamamlandi'::public.anlasma_durumu
    when 'surdur' then (select o.onceki_durum from public.anlasma_olaylari o where o.id = v_itiraz.olay_id)
  end;
  if v_yeni is null then
    raise exception 'Karar seçilmedi.' using errcode = '22023';
  end if;

  update public.itirazlar i set karar = v_gerekce, sonuc = p_sonuc where i.id = p_itiraz_id;
  update public.anlasmalar a set durum = v_yeni where a.id = v_anlasma.id;
  insert into public.anlasma_olaylari (anlasma_id, onceki_durum, yeni_durum, yapan_id, aciklama)
  values (v_anlasma.id, 'itirazda', v_yeni, v_ben, v_gerekce);
  insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, ayrinti)
  values (v_ben, 'itiraz_karari', 'itirazlar', p_itiraz_id,
          jsonb_build_object('anlasma_id', v_anlasma.id, 'sonuc', p_sonuc));
end;
$$;

-- ---------------------------------------------------------------------------
-- Yöneticinin yazışmaya erişimi
--
-- Yönetici sohbetleri ve mesajları tablodan okuyamaz. Yazışmayı yalnızca aşağıdaki
-- işlevle, yalnızca itiraz açılmış anlaşmada okur; her okuma işlem kaydına düşer.
-- ---------------------------------------------------------------------------
drop policy "sohbetler: taraflar ve yönetici okur" on public.sohbetler;
create policy "sohbetler: taraflar okur" on public.sohbetler
  for select to authenticated
  using (alici_id = (select auth.uid()) or saglayici_id = (select auth.uid()));

drop policy "mesajlar: sohbet tarafları ve yönetici okur" on public.mesajlar;
create policy "mesajlar: sohbet tarafları okur" on public.mesajlar
  for select to authenticated
  using (
    exists (
      select 1 from public.sohbetler s
      where s.id = sohbet_id
        and (s.alici_id = (select auth.uid()) or s.saglayici_id = (select auth.uid()))
    )
  );

-- En yeniden eskiye en fazla 51 mesaj; imleç verilirse ondan eskiler.
-- security definer gerekçesi: mesajlar yöneticiye, işlem kaydı herkese kapalıdır.
create function public.itiraz_yazismasi(
  p_itiraz_id uuid,
  p_zaman timestamptz default null,
  p_id uuid default null
)
returns table (id uuid, gonderen_id uuid, icerik text, olusturulma timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_anlasma uuid;
begin
  if (select public.yonetici_mi()) then
    select i.anlasma_id into v_anlasma
    from public.itirazlar i where i.id = p_itiraz_id and i.olay_id is not null;
  end if;
  if v_anlasma is null then
    raise exception 'İtiraz bulunamadı ya da yetki yok.' using errcode = '42501';
  end if;

  insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, ayrinti)
  values ((select auth.uid()), 'yazisma_okundu', 'itirazlar', p_itiraz_id,
          jsonb_build_object('anlasma_id', v_anlasma));

  return query
  select m.id, m.gonderen_id, m.icerik, m.olusturulma
  from public.mesajlar m
  join public.sohbetler s on s.id = m.sohbet_id
  where s.anlasma_id = v_anlasma
    and (p_zaman is null or (m.olusturulma, m.id) < (p_zaman, p_id))
  order by m.olusturulma desc, m.id desc
  limit 51;
end;
$$;

-- ---------------------------------------------------------------------------
-- Bildirimler: itiraz yanıtı ve karar
-- ---------------------------------------------------------------------------
create function public.itiraz_yanitini_bildir()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.bildirimler (kullanici_id, tur, baslik, govde, baglanti)
  select new.acan_id, 'itiraz_yaniti', a.baslik, left(new.yanit, 500), '/anlasmalar/' || a.id
  from public.anlasmalar a where a.id = new.anlasma_id;
  return null;
end;
$$;

create trigger itirazlar_yanit_bildir after update on public.itirazlar
  for each row
  when (new.olay_id is not null and new.durum = 'yanitlandi' and old.durum = 'acik')
  execute function public.itiraz_yanitini_bildir();

-- Kararın olayı "Sipariş: Üretimde" gibi değil, karar olarak bildirilir.
create or replace function public.anlasma_olayini_bildir()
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
      when new.onceki_durum = 'itirazda' and new.yeni_durum = 'iptal' then 'itiraz_iptal'
      when new.onceki_durum = 'itirazda' and new.yeni_durum = 'tamamlandi' then 'itiraz_tamamlandi'
      when new.onceki_durum = 'itirazda' then 'itiraz_surdur'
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

-- ---------------------------------------------------------------------------
-- İşlev yetkileri
-- ---------------------------------------------------------------------------
revoke execute on function
  public.puan_suresini_yaz(), public.firma_istatistigini_yenile(uuid[]),
  public.anlasma_istatistigini_yenile(), public.yeni_firma_istatistigi(),
  public.puani_hazirla(), public.puanlari_ac(), public.suresi_dolan_puanlari_ac(),
  public.itiraz_eki_denetle(text, uuid, uuid), public.itiraz_yanitini_bildir()
from public, anon, authenticated;
grant execute on function public.suresi_dolan_puanlari_ac() to service_role;

revoke execute on function
  public.anlasma_puanlari(uuid),
  public.itiraz_ac(uuid, timestamptz, public.itiraz_nedeni, text, text),
  public.itiraz_yanitla(uuid, text, text),
  public.itiraz_karar_ver(uuid, public.itiraz_sonucu, text),
  public.itiraz_yazismasi(uuid, timestamptz, uuid)
from public, anon;
grant execute on function
  public.anlasma_puanlari(uuid),
  public.itiraz_ac(uuid, timestamptz, public.itiraz_nedeni, text, text),
  public.itiraz_yanitla(uuid, text, text),
  public.itiraz_karar_ver(uuid, public.itiraz_sonucu, text),
  public.itiraz_yazismasi(uuid, timestamptz, uuid)
to authenticated;

-- ---------------------------------------------------------------------------
-- Depo: itiraz-ekleri (özel); yol  <kullanici_id>/<anlasma_id>/<dosya>
--
-- Anlaşmanın tarafı kendi klasörüne yükler. Taraflar okur; yönetici yalnızca
-- itiraz açılmış anlaşmanın eklerini okur. Güncelleme ve silme yoktur.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('itiraz-ekleri', 'itiraz-ekleri', false, 5242880,
        array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "itiraz-ekleri: anlaşmanın tarafı yükler" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'itiraz-ekleri'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.anlasmalar a
      where a.id::text = (storage.foldername(objects.name))[2]
        and (a.alici_id = (select auth.uid()) or a.saglayici_id = (select auth.uid()))
    )
  );

create policy "itiraz-ekleri: taraflar, itirazda yönetici okur" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'itiraz-ekleri'
    and (
      exists (
        select 1 from public.anlasmalar a
        where a.id::text = (storage.foldername(objects.name))[2]
          and (a.alici_id = (select auth.uid()) or a.saglayici_id = (select auth.uid()))
      )
      or (
        (select public.yonetici_mi())
        and exists (
          select 1 from public.itirazlar i
          where i.anlasma_id::text = (storage.foldername(objects.name))[2]
            and i.olay_id is not null
        )
      )
    )
  );
