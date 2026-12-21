-- Faz 7: Anlaşma ve sipariş. Durum makinesi, kapora ve numune adımları, itiraz ve iptal.
--
-- Yeni tablo yoktur. anlasmalar.durum yalnızca aşağıdaki iki işlevle değişir:
--   anlasma_ilerlet() : bütün geçişler (kapora gönderimi dışında)
--   kapora_gonder()   : alıcının "gönderdim" kaydı ve dekontu

-- ---------------------------------------------------------------------------
-- anlasmalar: anlaşma anının kopyası, kapora tutarı, sıranın kimde olduğu
--
-- İlan sonradan değişebilir ya da kaldırılabilir; profil adını da karşı taraf
-- okuyamaz. Bu yüzden talep metni ve taraf adları anlaşma açılırken kopyalanır.
-- Değerleri çağıran değil tetikleyici yazar.
-- ---------------------------------------------------------------------------
alter table public.anlasmalar
  add column tur public.gonderi_turu not null default 'uretim_talebi',
  add column baslik text not null default '',
  add column talep_aciklamasi text not null default '',
  add column parca_ad text,
  add column parca_aciklamasi text,
  add column alici_ad text not null default '',
  add column saglayici_ad text not null default '',
  -- Oran ve tutarlar anlaşma anında sabitlendiği için kapora da sabittir.
  add column kapora_tutari_kurus bigint not null generated always as (
    greatest(1, round(
      (birim_fiyat_kurus * adet + kalip_maliyeti_kurus + numune_ucreti_kurus)::numeric
      * kapora_orani / 100
    ))::bigint
  ) stored,
  -- Sıradaki adımı yapacak taraf; "Anlaşmalarım" listesinde bekleyenler bununla bulunur.
  add column sira_kimde uuid generated always as (
    case
      when durum in ('anlasildi', 'numune_gonderildi', 'teslim_edildi') then alici_id
      when durum in ('kapora_gonderildi', 'kapora_onaylandi', 'numune_onaylandi', 'uretimde')
        then saglayici_id
    end
  ) stored;

create function public.anlasma_kopyasini_yaz()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select g.tur, g.baslik, g.aciklama into strict new.tur, new.baslik, new.talep_aciklamasi
  from public.gonderiler g where g.id = new.gonderi_id;

  select p.ad, p.aciklama into new.parca_ad, new.parca_aciklamasi
  from public.teklifler t
  join public.gonderi_parcalari p on p.id = t.parca_id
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

revoke execute on function public.anlasma_kopyasini_yaz() from public, anon, authenticated;

create trigger anlasmalar_kopya before insert on public.anlasmalar
  for each row execute function public.anlasma_kopyasini_yaz();

-- Faz 6'da açılmış anlaşmalar.
update public.anlasmalar a
set tur = g.tur, baslik = g.baslik, talep_aciklamasi = g.aciklama,
    parca_ad = (select p.ad from public.gonderi_parcalari p where p.id = t.parca_id),
    parca_aciklamasi = (select p.aciklama from public.gonderi_parcalari p where p.id = t.parca_id),
    alici_ad = coalesce((select f.ad from public.firmalar f where f.sahip_id = a.alici_id),
                        (select p.ad_soyad from public.profiller p where p.id = a.alici_id)),
    saglayici_ad = coalesce((select f.ad from public.firmalar f where f.sahip_id = a.saglayici_id),
                            (select p.ad_soyad from public.profiller p where p.id = a.saglayici_id))
from public.gonderiler g, public.teklifler t
where g.id = a.gonderi_id and t.id = a.teklif_id;

-- "Anlaşmalarım" imleçle sayfalanır.
drop index public.anlasmalar_alici_idx;
drop index public.anlasmalar_saglayici_idx;
create index anlasmalar_alici_idx on public.anlasmalar (alici_id, olusturulma desc, id desc);
create index anlasmalar_saglayici_idx on public.anlasmalar (saglayici_id, olusturulma desc, id desc);
create index anlasmalar_sira_idx on public.anlasmalar (sira_kimde, olusturulma desc, id desc);

-- ---------------------------------------------------------------------------
-- Kapora kaydı ve itiraz, kendilerini doğuran olaya bağlanır.
--
-- olay_id sütununa istemcinin yazma yetkisi yoktur. Tabloya doğrudan eklenen
-- satır olaya bağlı olmadığından siparişi etkilemez ve ekranda gösterilmez.
-- ---------------------------------------------------------------------------
alter table public.kapora_kayitlari
  add column olay_id uuid references public.anlasma_olaylari (id) on delete cascade,
  add column ulasmadi_zamani timestamptz,
  add constraint kapora_kayitlari_olay_tekil unique (olay_id),
  add constraint kapora_kayitlari_sonuc_tutarli check (not (onaylandi and ulasmadi_zamani is not null));
create unique index kapora_kayitlari_dekont_tekil
  on public.kapora_kayitlari (dekont_yolu) where olay_id is not null;

alter table public.itirazlar
  add column olay_id uuid references public.anlasma_olaylari (id) on delete cascade,
  add constraint itirazlar_olay_tekil unique (olay_id);

-- ---------------------------------------------------------------------------
-- Geçiş tablosu: hangi durumdan hangisine, kimin geçebileceği. Kuralın tek kaynağı
-- budur; src/lib/anlasma/kurallar.ts ekran için aynısını tutar ve yetki testi
-- ikisini satır satır karşılaştırır.
--
--   numune   : boşsa fark etmez; doluysa anlaşmanın numune değeriyle aynı olmalı
--   kapora   : boşsa fark etmez; doluysa daha önce kapora bildirilmiş (true) ya da
--              hiç bildirilmemiş (false) olmalı
--   gerekce  : açıklama zorunlu mu
--
-- İptal yalnızca para gönderilmeden yapılır. Alıcı kapora bildirdiyse sağlayıcı
-- tek başına iptal edemez; para hareketi varsa anlaşmazlık itirazla çözülür.
-- ---------------------------------------------------------------------------
create function public.anlasma_gecisleri()
returns table (
  onceki public.anlasma_durumu,
  yeni public.anlasma_durumu,
  taraf text,
  numune boolean,
  kapora boolean,
  gerekce boolean
)
language sql
immutable
set search_path = ''
as $$
  select v.onceki::public.anlasma_durumu, v.yeni::public.anlasma_durumu,
         v.taraf, v.numune, v.kapora, v.gerekce
  from (values
    ('anlasildi',         'kapora_gonderildi', 'alici',     null::boolean, null::boolean, false),
    ('kapora_gonderildi', 'kapora_onaylandi',  'saglayici', null,  null,  false),
    ('kapora_gonderildi', 'anlasildi',         'saglayici', null,  null,  true),   -- ulaşmadı
    ('kapora_onaylandi',  'numune_gonderildi', 'saglayici', true,  null,  false),
    ('kapora_onaylandi',  'uretimde',          'saglayici', false, null,  false),
    ('numune_gonderildi', 'numune_onaylandi',  'alici',     null,  null,  false),
    ('numune_gonderildi', 'kapora_onaylandi',  'alici',     null,  null,  true),   -- düzeltme
    ('numune_onaylandi',  'uretimde',          'saglayici', null,  null,  false),
    ('uretimde',          'teslim_edildi',     'saglayici', null,  null,  false),
    ('teslim_edildi',     'tamamlandi',        'alici',     null,  null,  false),
    ('anlasildi',         'iptal',             'alici',     null,  null,  true),
    ('anlasildi',         'iptal',             'saglayici', null,  false, true),
    ('anlasildi',         'itirazda',          'alici',     null,  true,  true),
    ('anlasildi',         'itirazda',          'saglayici', null,  true,  true),
    ('kapora_gonderildi', 'itirazda',          'alici',     null,  null,  true),
    ('kapora_gonderildi', 'itirazda',          'saglayici', null,  null,  true),
    ('kapora_onaylandi',  'itirazda',          'alici',     null,  null,  true),
    ('kapora_onaylandi',  'itirazda',          'saglayici', null,  null,  true),
    ('numune_gonderildi', 'itirazda',          'alici',     null,  null,  true),
    ('numune_gonderildi', 'itirazda',          'saglayici', null,  null,  true),
    ('numune_onaylandi',  'itirazda',          'alici',     null,  null,  true),
    ('numune_onaylandi',  'itirazda',          'saglayici', null,  null,  true),
    ('uretimde',          'itirazda',          'alici',     null,  null,  true),
    ('uretimde',          'itirazda',          'saglayici', null,  null,  true),
    ('teslim_edildi',     'itirazda',          'alici',     null,  null,  true),
    ('teslim_edildi',     'itirazda',          'saglayici', null,  null,  true)
  ) as v (onceki, yeni, taraf, numune, kapora, gerekce);
$$;

revoke execute on function public.anlasma_gecisleri() from public, anon, authenticated;
grant execute on function public.anlasma_gecisleri() to service_role;

-- ---------------------------------------------------------------------------
-- Geçişin ortak gövdesi (iç işlev; istemciye kapalı). Anlaşma satırını kilitler,
-- yetkiyi ve sırayı denetler, durumu değiştirir ve olayı yazar.
--
-- p_surum, kullanıcının ekranda gördüğü anlasmalar.guncellenme değeridir. Aynı
-- düğmeye iki kez basılırsa ikinci istek kilidi bekler, sürümü eski bulur ve
-- olay yazmaz. Hata kodları: 42501 yetki yok ya da sıra karşı tarafta, AN001
-- anlaşma bu arada değişmiş, AN002 bu durumdan böyle bir geçiş yok, AN003
-- gerekçe eksik.
-- ---------------------------------------------------------------------------
create function public.anlasma_gecir(
  p_anlasma_id uuid,
  p_yeni public.anlasma_durumu,
  p_surum timestamptz,
  p_aciklama text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_anlasma public.anlasmalar;
  v_taraf text;
  v_kapora boolean;
  v_gerekce boolean;
  v_aciklama text := nullif(btrim(p_aciklama, E' \t\r\n'), '');
  v_olay uuid;
begin
  select a.* into v_anlasma
  from public.anlasmalar a
  where a.id = p_anlasma_id and v_ben in (a.alici_id, a.saglayici_id)
  for update;
  if not found then
    raise exception 'Anlaşma bulunamadı ya da yetki yok.' using errcode = '42501';
  end if;
  if v_anlasma.guncellenme is distinct from p_surum then
    raise exception 'Anlaşma bu arada değişmiş.' using errcode = 'AN001';
  end if;

  v_taraf := case when v_anlasma.alici_id = v_ben then 'alici' else 'saglayici' end;
  v_kapora := exists (
    select 1 from public.kapora_kayitlari k
    where k.anlasma_id = p_anlasma_id and k.olay_id is not null
  );

  select g.gerekce into v_gerekce
  from public.anlasma_gecisleri() g
  where g.onceki = v_anlasma.durum and g.yeni = p_yeni and g.taraf = v_taraf
    and (g.numune is null or g.numune = v_anlasma.numune)
    and (g.kapora is null or g.kapora = v_kapora);
  if not found then
    if exists (
      select 1 from public.anlasma_gecisleri() g
      where g.onceki = v_anlasma.durum and g.yeni = p_yeni and g.taraf <> v_taraf
        and (g.numune is null or g.numune = v_anlasma.numune)
        and (g.kapora is null or g.kapora = v_kapora)
    ) then
      raise exception 'Bu adımı karşı taraf yapar.' using errcode = '42501';
    end if;
    raise exception 'Bu durumdan böyle bir geçiş yok.' using errcode = 'AN002';
  end if;
  if v_gerekce and char_length(coalesce(v_aciklama, '')) < 10 then
    raise exception 'Gerekçe gerekli.' using errcode = 'AN003';
  end if;

  update public.anlasmalar set durum = p_yeni where id = p_anlasma_id;
  insert into public.anlasma_olaylari (anlasma_id, onceki_durum, yeni_durum, yapan_id, aciklama)
  values (p_anlasma_id, v_anlasma.durum, p_yeni, v_ben, v_aciklama)
  returning id into v_olay;

  -- Bekleyen kapora kaydının sonucu, geçişle aynı işlemde yazılır.
  if v_anlasma.durum = 'kapora_gonderildi' and p_yeni in ('kapora_onaylandi', 'anlasildi') then
    update public.kapora_kayitlari k
    set onaylandi = (p_yeni = 'kapora_onaylandi'),
        onaylayan_id = case when p_yeni = 'kapora_onaylandi' then v_ben end,
        onay_zamani = case when p_yeni = 'kapora_onaylandi' then now() end,
        ulasmadi_zamani = case when p_yeni = 'anlasildi' then now() end
    where k.anlasma_id = p_anlasma_id and k.olay_id is not null
      and not k.onaylandi and k.ulasmadi_zamani is null;
  end if;

  if p_yeni = 'itirazda' then
    insert into public.itirazlar (anlasma_id, acan_id, gerekce, olay_id)
    values (p_anlasma_id, v_ben, v_aciklama, v_olay);
  end if;
  return v_olay;
end;
$$;

revoke execute on function
  public.anlasma_gecir(uuid, public.anlasma_durumu, timestamptz, text)
from public, anon, authenticated;

-- Tarafların çağırdığı geçiş. security definer gerekçesi: durum ve olay
-- tablolarına kullanıcının yazma yetkisi yoktur; yetki anlasma_gecir içinde denetlenir.
create function public.anlasma_ilerlet(
  p_anlasma_id uuid,
  p_yeni public.anlasma_durumu,
  p_surum timestamptz,
  p_aciklama text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_yeni = 'kapora_gonderildi' then
    raise exception 'Kapora gönderimi kapora_gonder ile kaydedilir.' using errcode = 'AN002';
  end if;
  perform public.anlasma_gecir(p_anlasma_id, p_yeni, p_surum, p_aciklama);
end;
$$;

-- Alıcının "gönderdim" kaydı. Tutar istemciden alınmaz; anlaşmada sabitlenen
-- kaporadır. Dekont, alıcının bu anlaşmaya ait klasöründe olmalıdır.
-- security definer gerekçesi: anlasma_ilerlet ile aynıdır.
create function public.kapora_gonder(
  p_anlasma_id uuid,
  p_surum timestamptz,
  p_gonderim_tarihi date,
  p_dekont_yolu text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_olay uuid;
  v_anlasma public.anlasmalar;
begin
  v_olay := public.anlasma_gecir(p_anlasma_id, 'kapora_gonderildi', p_surum, null);
  select a.* into strict v_anlasma from public.anlasmalar a where a.id = p_anlasma_id;

  if p_gonderim_tarihi is null or p_gonderim_tarihi not between
      (v_anlasma.olusturulma at time zone 'Europe/Istanbul')::date
      and (now() at time zone 'Europe/Istanbul')::date then
    raise exception 'new row violates check constraint "kapora_kayitlari_tarih_aralik"'
      using errcode = '23514', constraint = 'kapora_kayitlari_tarih_aralik';
  end if;
  if p_dekont_yolu is not null and p_dekont_yolu !~ (
    '^' || v_anlasma.alici_id || '/' || p_anlasma_id || '/[0-9a-f-]{36}\.(pdf|jpg|png)$'
  ) then
    raise exception 'Dekont bu anlaşmanın klasöründe değil.' using errcode = '42501';
  end if;

  insert into public.kapora_kayitlari (
    anlasma_id, gonderen_id, tutar_kurus, gonderim_tarihi, dekont_yolu, olay_id
  ) values (
    p_anlasma_id, v_anlasma.alici_id, v_anlasma.kapora_tutari_kurus, p_gonderim_tarihi,
    p_dekont_yolu, v_olay
  );
end;
$$;

revoke execute on function
  public.anlasma_ilerlet(uuid, public.anlasma_durumu, timestamptz, text),
  public.kapora_gonder(uuid, timestamptz, date, text)
from public, anon;
grant execute on function
  public.anlasma_ilerlet(uuid, public.anlasma_durumu, timestamptz, text),
  public.kapora_gonder(uuid, timestamptz, date, text)
to authenticated;

-- ---------------------------------------------------------------------------
-- Dekont: taraflar okur. Yönetici, bir kapora kaydına bağlı dekontu yalnızca
-- anlaşmada itiraz açıldıysa okur; hiçbir kayda bağlı olmayan dosyayı görebilir.
-- ---------------------------------------------------------------------------
drop policy "dekontlar: taraflar ve yönetici okur" on storage.objects;

create policy "dekontlar: taraflar, itirazda yönetici okur" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'dekontlar'
    and (
      exists (
        select 1 from public.anlasmalar a
        where a.id::text = (storage.foldername(objects.name))[2]
          and (a.alici_id = (select auth.uid()) or a.saglayici_id = (select auth.uid()))
      )
      or (
        (select public.yonetici_mi())
        and (
          exists (
            select 1 from public.itirazlar i
            where i.anlasma_id::text = (storage.foldername(objects.name))[2]
              and i.olay_id is not null
          )
          or not exists (
            select 1 from public.kapora_kayitlari k
            where k.dekont_yolu = objects.name and k.olay_id is not null
          )
        )
      )
    )
  );
