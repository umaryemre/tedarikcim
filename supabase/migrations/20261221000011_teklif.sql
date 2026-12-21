-- Faz 6: Teklif. Parça bazlı teklif, geçerlilik tarihi, numune ücreti, ret nedeni;
-- teklif verme kuralı, kilitli kabul ve ret işlevleri.

-- ---------------------------------------------------------------------------
-- teklifler: yeni sütunlar
--
-- parca_id boşsa teklif talebin tamamı içindir. Bileşik yabancı anahtar, parçanın
-- aynı ilana ait olmasını sağlar; teklif almış parça silinemez. İşlem sonunda
-- denetlenir: ilan silinirken parçalar ve teklifler birlikte gidebilsin.
-- Boş para alanı "belirtilmedi", sıfır "ücret yok" demektir.
-- ---------------------------------------------------------------------------
alter table public.gonderi_parcalari
  add constraint gonderi_parcalari_ilan_tekil unique (id, gonderi_id);

alter table public.teklifler
  add column parca_id uuid,
  add column numune_ucreti_kurus bigint,
  add column gecerlilik_tarihi date not null
    default ((now() at time zone 'Europe/Istanbul')::date + 14),
  add column ret_nedeni text
    constraint teklifler_ret_nedeni_uzunluk check (char_length(ret_nedeni) between 1 and 500),
  alter column kalip_maliyeti_kurus drop not null,
  alter column kalip_maliyeti_kurus drop default,
  add constraint teklifler_parca_fk foreign key (parca_id, gonderi_id)
    references public.gonderi_parcalari (id, gonderi_id) deferrable initially deferred,
  add constraint teklifler_numune_ucreti_tutarli check (numune or numune_ucreti_kurus is null),
  add constraint teklifler_ret_nedeni_tutarli check (durum = 'ret' or ret_nedeni is null),
  -- Üst sınırlar src/lib/teklif/kurallar.ts ile aynıdır.
  add constraint teklifler_sinirlar check (
    birim_fiyat_kurus between 1 and 100000000
    and en_az_adet <= 100000000
    and sure_gun <= 730
    and kalip_maliyeti_kurus <= 1000000000
    and numune_ucreti_kurus between 0 and 1000000000
  );

grant insert (parca_id, numune_ucreti_kurus, gecerlilik_tarihi)
  on table public.teklifler to authenticated;
grant update (numune_ucreti_kurus, gecerlilik_tarihi)
  on table public.teklifler to authenticated;

-- Bir firma aynı kapsama (tamamı ya da tek parça) aynı anda tek bekleyen teklif verir.
drop index public.teklifler_bekleyen_tekil;
create unique index teklifler_bekleyen_tekil
  on public.teklifler (gonderi_id, veren_id, parca_id) nulls not distinct
  where durum = 'beklemede';
create index teklifler_parca_idx on public.teklifler (parca_id) where parca_id is not null;

-- "Verdiğim teklifler" imleçle sayfalanır.
drop index public.teklifler_veren_idx;
create index teklifler_veren_idx on public.teklifler (veren_id, olusturulma desc, id desc);

-- Anlaşma, teklifteki bütün tutarları kabul anındaki haliyle saklar.
alter table public.anlasmalar
  add column numune_ucreti_kurus bigint not null default 0
    constraint anlasmalar_numune_ucreti_negatif_degil check (numune_ucreti_kurus >= 0);

-- Karşılaştırma tablosunda firma tek sorguda gelsin (bkz. Faz 4, ilan).
create function public.firma(public.teklifler)
returns setof public.firmalar
rows 1
language sql
stable
set search_path = ''
as $$
  select f.* from public.firmalar f where f.sahip_id = $1.veren_id;
$$;

revoke execute on function public.firma(public.teklifler) from public;
grant execute on function public.firma(public.teklifler) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Teklif veren, ilan kapansa da ilanı okur (yönetici kaldırdıysa okumaz).
--
-- security definer gerekçesi: teklifler kuralı gonderiler tablosuna bakar; kural
-- içinden doğrudan okumak sonsuz döngü olurdu. Yalnızca oturumdaki kullanıcının
-- kendi tekliflerini sorgular.
-- ---------------------------------------------------------------------------
create function public.teklif_verdigim_ilanlar()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select t.gonderi_id from public.teklifler t where t.veren_id = (select auth.uid());
$$;

revoke execute on function public.teklif_verdigim_ilanlar() from public, anon;
grant execute on function public.teklif_verdigim_ilanlar() to authenticated, service_role;

drop policy "gonderiler: oturumlu görebildiğini okur" on public.gonderiler;
create policy "gonderiler: oturumlu görebildiğini okur" on public.gonderiler
  for select to authenticated
  using (
    sahip_id = (select auth.uid())
    or (select public.yonetici_mi())
    or (
      durum = 'yayinda'
      and (gorunurluk = 'herkes' or (select public.dogrulanmis_mi()))
    )
    or (durum <> 'kaldirildi' and id in (select public.teklif_verdigim_ilanlar()))
  );

-- Arama aynı görünürlük kuralını yineler (bkz. Faz 5).
create or replace function public.gonderi_ara_kimlikler(p_metin text)
returns setof uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sorgu tsquery := public.arama_sorgusu(p_metin);
  v_hepsi boolean := public.dogrulanmis_mi() or public.yonetici_mi();
begin
  return query
    select g.id from public.gonderiler g
    where public.arama_vektoru(g.baslik || ' ' || g.aciklama) @@ v_sorgu
      and g.durum = 'yayinda'
      and (
        g.gorunurluk = 'herkes' or v_hepsi or g.sahip_id = (select auth.uid())
        or g.id in (select public.teklif_verdigim_ilanlar())
      );
end;
$$;

-- ---------------------------------------------------------------------------
-- İlanın anlaşma yapılmış kapsamları: parça kimliği, tamamı için boş satır.
-- İptal edilen anlaşma kapsamı yeniden açar.
--
-- security definer gerekçesi: teklif verecek firma, başkasının anlaşmasını
-- okuyamaz; yalnızca hangi parçanın kapandığını öğrenir. İlanı göremeyene boş döner.
-- ---------------------------------------------------------------------------
create function public.anlasilan_kapsamlar(p_gonderi_id uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select t.parca_id
  from public.anlasmalar a
  join public.teklifler t on t.id = a.teklif_id
  join public.gonderiler g on g.id = a.gonderi_id
  where a.gonderi_id = p_gonderi_id
    and a.durum <> 'iptal'
    and (
      g.sahip_id = (select auth.uid())
      or public.yonetici_mi()
      or (g.durum = 'yayinda' and (g.gorunurluk = 'herkes' or public.dogrulanmis_mi()))
    );
$$;

revoke execute on function public.anlasilan_kapsamlar(uuid) from public, anon;
grant execute on function public.anlasilan_kapsamlar(uuid) to authenticated, service_role;

-- İç denetim: bu kapsamda yeni anlaşma yapılabilir mi? Tamamı için yapılan anlaşma
-- her parçayı, tek parçanın anlaşması da "tamamı" kapsamını kapatır.
create function public.teklif_kapsami_acik(p_gonderi_id uuid, p_parca_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select not exists (
    select 1
    from public.anlasmalar a
    join public.teklifler t on t.id = a.teklif_id
    where a.gonderi_id = p_gonderi_id
      and a.durum <> 'iptal'
      and (p_parca_id is null or t.parca_id is null or t.parca_id = p_parca_id)
  );
$$;

revoke execute on function public.teklif_kapsami_acik(uuid, uuid) from public, anon, authenticated;
grant execute on function public.teklif_kapsami_acik(uuid, uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Teklif verme kuralı. RLS sahipliği ve ilanın görünürlüğünü denetler; burada tür
-- ile rol eşleşmesi, geçerlilik tarihi ve kapsamın açıklığı denetlenir.
--
-- İlan satırı kilitlenir: kabul işlemi sürerken gelen teklif onun bitmesini bekler
-- ve kapanan ilana yazılamaz. security definer gerekçesi: teklif verenin ilan
-- satırını kilitleme, anlaşmaları okuma yetkisi yoktur.
-- ---------------------------------------------------------------------------
create function public.teklif_kuralini_denetle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bugun date := (now() at time zone 'Europe/Istanbul')::date;
  v_ilan record;
begin
  if tg_op = 'INSERT' or new.gecerlilik_tarihi is distinct from old.gecerlilik_tarihi then
    if new.gecerlilik_tarihi not between v_bugun and v_bugun + 180 then
      raise exception 'new row violates check constraint "teklifler_gecerlilik_aralik"'
        using errcode = '23514', constraint = 'teklifler_gecerlilik_aralik';
    end if;
  end if;
  if tg_op = 'UPDATE' then
    return null;
  end if;

  select g.tur, g.durum, g.sahip_id into v_ilan
  from public.gonderiler g where g.id = new.gonderi_id for share;

  if v_ilan.durum <> 'yayinda' or v_ilan.sahip_id = new.veren_id or not exists (
    select 1 from public.kullanici_rolleri r
    where r.kullanici_id = new.veren_id
      and (
        (v_ilan.tur = 'uretim_talebi' and r.rol = 'uretici')
        or (v_ilan.tur = 'toptan_alim' and r.rol = 'toptanci')
      )
  ) then
    raise exception 'Bu ilana teklif verme yetkisi yok.' using errcode = '42501';
  end if;

  if not public.teklif_kapsami_acik(new.gonderi_id, new.parca_id) then
    raise exception 'new row violates check constraint "teklifler_kapsam_acik"'
      using errcode = '23514', constraint = 'teklifler_kapsam_acik';
  end if;
  return null;
end;
$$;

revoke execute on function public.teklif_kuralini_denetle() from public, anon, authenticated;

create trigger teklifler_kural after insert or update of gecerlilik_tarihi on public.teklifler
  for each row when (new.durum = 'beklemede')
  execute function public.teklif_kuralini_denetle();

-- ---------------------------------------------------------------------------
-- Teklif, talebin adedine göre verilir: bekleyen ya da kabul edilmiş teklif varken
-- adet değişemez. Anlaşması tamamlanmış ilan da yeniden yayınlanamaz.
-- security definer gerekçesi: anlaşma ve teklif satırları RLS'ten bağımsız sayılır.
-- ---------------------------------------------------------------------------
create function public.teklifli_ilani_koru()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.adet <> old.adet and exists (
    select 1 from public.teklifler t
    where t.gonderi_id = new.id and t.parca_id is null and t.durum in ('beklemede', 'kabul')
  ) then
    raise exception 'new row violates check constraint "gonderiler_teklifli_adet"'
      using errcode = '23514', constraint = 'gonderiler_teklifli_adet';
  end if;
  if new.durum = 'yayinda' and old.durum <> 'yayinda' and public.ilan_anlasmasi_tamam(new.id) then
    raise exception 'new row violates check constraint "gonderiler_anlasma_tamam"'
      using errcode = '23514', constraint = 'gonderiler_anlasma_tamam';
  end if;
  return new;
end;
$$;

create function public.teklifli_parcayi_koru()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.adet <> old.adet and exists (
    select 1 from public.teklifler t
    where t.parca_id = new.id and t.durum in ('beklemede', 'kabul')
  ) then
    raise exception 'new row violates check constraint "gonderi_parcalari_teklifli_adet"'
      using errcode = '23514', constraint = 'gonderi_parcalari_teklifli_adet';
  end if;
  return new;
end;
$$;

-- Tamamı için ya da bütün parçalar için ayrı ayrı anlaşma yapıldıysa doğrudur.
create function public.ilan_anlasmasi_tamam(p_gonderi_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.anlasmalar a
    join public.teklifler t on t.id = a.teklif_id
    where a.gonderi_id = p_gonderi_id and a.durum <> 'iptal' and t.parca_id is null
  ) or (
    exists (select 1 from public.gonderi_parcalari p where p.gonderi_id = p_gonderi_id)
    and not exists (
      select 1 from public.gonderi_parcalari p
      where p.gonderi_id = p_gonderi_id
        and public.teklif_kapsami_acik(p_gonderi_id, p.id)
    )
  );
$$;

revoke execute on function
  public.teklifli_ilani_koru(), public.teklifli_parcayi_koru(), public.ilan_anlasmasi_tamam(uuid)
from public, anon, authenticated;
grant execute on function public.ilan_anlasmasi_tamam(uuid) to service_role;

create trigger gonderiler_teklif_koru before update of adet, durum on public.gonderiler
  for each row execute function public.teklifli_ilani_koru();
create trigger gonderi_parcalari_teklif_koru before update of adet on public.gonderi_parcalari
  for each row execute function public.teklifli_parcayi_koru();

-- ---------------------------------------------------------------------------
-- Kabul: teklif kabul edilir, anlaşma kaydı açılır, aynı kapsamın bekleyen
-- teklifleri kapanır. Hepsi tek işlemdedir.
--
-- Önce ilan satırı kilitlenir; aynı ilandaki eşzamanlı kabuller sıraya girer ve
-- ikincisi kapsamı kapanmış bulur. p_surum, alıcının ekranda gördüğü teklifin
-- guncellenme değeridir: bu arada fiyat değiştiyse kabul edilmez.
--
-- security definer gerekçesi: anlasmalar, anlasma_olaylari ve islem_kaydi
-- tablolarına kullanıcının yazma yetkisi yoktur. Yetki (ilan sahipliği) içeride
-- denetlenir. Hata kodları: 42501 yetki, TK001 karar verilmiş, TK002 süresi dolmuş,
-- TK003 teklif değişmiş, TK004 kapsam kapalı, TK005 ilan kaldırılmış.
-- ---------------------------------------------------------------------------
create function public.teklif_kabul(p_teklif_id uuid, p_surum timestamptz)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_bugun date := (now() at time zone 'Europe/Istanbul')::date;
  v_ilan public.gonderiler;
  v_teklif public.teklifler;
  v_adet integer;
  v_kapora smallint;
  v_anlasma uuid;
  v_kapanan integer;
begin
  select g.* into v_ilan
  from public.gonderiler g
  where g.id = (select t.gonderi_id from public.teklifler t where t.id = p_teklif_id)
    and g.sahip_id = v_ben
  for update;
  if not found then
    raise exception 'Teklif bulunamadı ya da karar yetkisi yok.' using errcode = '42501';
  end if;
  if v_ilan.durum = 'kaldirildi' then
    raise exception 'İlan kaldırılmış.' using errcode = 'TK005';
  end if;

  select t.* into strict v_teklif from public.teklifler t where t.id = p_teklif_id for update;
  if v_teklif.durum <> 'beklemede' then
    raise exception 'Teklif hakkında karar verilmiş.' using errcode = 'TK001';
  end if;
  if v_teklif.gecerlilik_tarihi < v_bugun then
    raise exception 'Teklifin süresi dolmuş.' using errcode = 'TK002';
  end if;
  if v_teklif.guncellenme is distinct from p_surum then
    raise exception 'Teklif bu arada değişmiş.' using errcode = 'TK003';
  end if;
  if not public.teklif_kapsami_acik(v_ilan.id, v_teklif.parca_id) then
    raise exception 'Bu kapsam için anlaşma yapılmış.' using errcode = 'TK004';
  end if;

  v_adet := v_ilan.adet;
  if v_teklif.parca_id is not null then
    select p.adet into strict v_adet from public.gonderi_parcalari p where p.id = v_teklif.parca_id;
  end if;
  select f.kapora_orani into v_kapora from public.firmalar f where f.sahip_id = v_teklif.veren_id;

  update public.teklifler set durum = 'kabul' where id = v_teklif.id;

  insert into public.anlasmalar (
    teklif_id, gonderi_id, alici_id, saglayici_id, adet, birim_fiyat_kurus,
    kalip_maliyeti_kurus, numune, numune_ucreti_kurus, kapora_orani
  ) values (
    v_teklif.id, v_ilan.id, v_ben, v_teklif.veren_id, v_adet, v_teklif.birim_fiyat_kurus,
    coalesce(v_teklif.kalip_maliyeti_kurus, 0), v_teklif.numune,
    -- Firması olmayan hesapta tablonun varsayılan kapora oranı geçerlidir.
    coalesce(v_teklif.numune_ucreti_kurus, 0), coalesce(v_kapora, 30)
  ) returning id into v_anlasma;

  insert into public.anlasma_olaylari (anlasma_id, yeni_durum, yapan_id)
  values (v_anlasma, 'anlasildi', v_ben);

  -- Tamamı kabul edildiyse hepsi, parça kabul edildiyse yalnızca aynı parçanınkiler.
  update public.teklifler t
  set durum = case when t.gecerlilik_tarihi < v_bugun then 'suresi_doldu' else 'ret' end::public.teklif_durumu,
      ret_nedeni = case when t.gecerlilik_tarihi < v_bugun then null
                        else 'Alıcı başka bir teklifi kabul etti.' end
  where t.gonderi_id = v_ilan.id
    and t.durum = 'beklemede'
    and (v_teklif.parca_id is null or t.parca_id = v_teklif.parca_id);
  get diagnostics v_kapanan = row_count;

  if public.ilan_anlasmasi_tamam(v_ilan.id) then
    update public.gonderiler set durum = 'kapandi' where id = v_ilan.id and durum = 'yayinda';
  end if;

  insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, ayrinti)
  values (v_ben, 'teklif_kabul', 'teklifler', v_teklif.id, jsonb_build_object(
    'gonderi_id', v_ilan.id, 'anlasma_id', v_anlasma, 'kapanan_teklif', v_kapanan));

  return v_anlasma;
end;
$$;

-- Ret: ilan sahibi, bekleyen teklifi isteğe bağlı nedenle reddeder.
-- security definer gerekçesi: karar sütunlarına ve islem_kaydi tablosuna
-- kullanıcının yazma yetkisi yoktur; sahiplik içeride denetlenir.
create function public.teklif_reddet(p_teklif_id uuid, p_neden text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_teklif public.teklifler;
begin
  select t.* into v_teklif
  from public.teklifler t
  join public.gonderiler g on g.id = t.gonderi_id
  where t.id = p_teklif_id and g.sahip_id = v_ben
  for update of t;
  if not found then
    raise exception 'Teklif bulunamadı ya da karar yetkisi yok.' using errcode = '42501';
  end if;
  if v_teklif.durum <> 'beklemede' then
    raise exception 'Teklif hakkında karar verilmiş.' using errcode = 'TK001';
  end if;

  update public.teklifler
  set durum = 'ret', ret_nedeni = nullif(btrim(p_neden), '')
  where id = p_teklif_id;

  insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, ayrinti)
  values (v_ben, 'teklif_ret', 'teklifler', p_teklif_id,
          jsonb_build_object('gonderi_id', v_teklif.gonderi_id));
end;
$$;

revoke execute on function
  public.teklif_kabul(uuid, timestamptz), public.teklif_reddet(uuid, text)
from public, anon;
grant execute on function
  public.teklif_kabul(uuid, timestamptz), public.teklif_reddet(uuid, text)
to authenticated;
