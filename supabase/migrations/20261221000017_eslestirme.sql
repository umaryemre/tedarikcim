-- Faz 12: benzerlik araması ve eşleştirme.
--
-- Aranan her metin (firmanın tanıtım cümlesi, yeteneği, ürünü; talep ve talebin
-- parçası) `arama_kayitlari` tablosunda bir satırdır ve vektörü yanında durur.
-- Satırları tetikleyiciler yazar. Vektörü sunucu hesaplar; metin değişmedikçe
-- satıra dokunulmadığı için vektör bir kez hesaplanır.

create extension if not exists vector with schema extensions;

-- ---------------------------------------------------------------------------
-- arama_kayitlari: istemciye tümüyle kapalıdır; içinde gizli ilanların metni de
-- vardır. Okuma yalnızca aşağıdaki, görünürlüğü kendisi denetleyen işlevlerle olur.
-- ---------------------------------------------------------------------------
create table public.arama_kayitlari (
  id uuid primary key default gen_random_uuid(),
  tur text not null
    constraint arama_kayitlari_tur_gecerli
      check (tur in ('tanitim', 'yetenek', 'urun', 'talep', 'parca')),
  firma_id uuid references public.firmalar (id) on delete cascade,
  stok_urunu_id uuid references public.stok_urunleri (id) on delete cascade,
  gonderi_id uuid references public.gonderiler (id) on delete cascade,
  parca_id uuid references public.gonderi_parcalari (id) on delete cascade,
  metin text not null
    constraint arama_kayitlari_metin_uzunluk check (char_length(metin) between 2 and 1500),
  -- Boşsa henüz hesaplanmamıştır; kayıt o sırada yalnızca metinle bulunur.
  vektor extensions.vector(768),
  olusturulma timestamptz not null default now(),
  guncellenme timestamptz not null default now(),
  constraint arama_kayitlari_kaynak_tek check (
    case tur
      when 'urun' then stok_urunu_id is not null and num_nonnulls(firma_id, gonderi_id, parca_id) = 0
      when 'talep' then gonderi_id is not null and num_nonnulls(firma_id, stok_urunu_id, parca_id) = 0
      when 'parca' then parca_id is not null and num_nonnulls(firma_id, stok_urunu_id, gonderi_id) = 0
      else firma_id is not null and num_nonnulls(stok_urunu_id, gonderi_id, parca_id) = 0
    end
  ),
  constraint arama_kayitlari_firma_tekil unique (firma_id, tur, metin),
  constraint arama_kayitlari_urun_tekil unique (stok_urunu_id),
  constraint arama_kayitlari_gonderi_tekil unique (gonderi_id),
  constraint arama_kayitlari_parca_tekil unique (parca_id)
);

create trigger arama_kayitlari_guncellenme before update on public.arama_kayitlari
  for each row execute function public.guncellenme_ayarla();
create trigger askida_engelle before insert or update or delete on public.arama_kayitlari
  for each statement execute function public.askida_engelle();

alter table public.arama_kayitlari enable row level security;
revoke all on table public.arama_kayitlari from anon, authenticated;
grant select, insert, update, delete on table public.arama_kayitlari to service_role;
create policy "arama_kayitlari: yalnızca sunucu" on public.arama_kayitlari
  for all to service_role using (true) with check (true);

-- Satıcı ve talep tarafı ayrı aranır; her birinin kendi dizini vardır.
create index arama_kayitlari_sunan_vektor_idx on public.arama_kayitlari
  using hnsw (vektor extensions.vector_cosine_ops) where tur in ('tanitim', 'yetenek', 'urun');
create index arama_kayitlari_talep_vektor_idx on public.arama_kayitlari
  using hnsw (vektor extensions.vector_cosine_ops) where tur in ('talep', 'parca');
create index arama_kayitlari_metin_idx on public.arama_kayitlari
  using gin (public.arama_vektoru(metin));
create index arama_kayitlari_bekleyen_idx on public.arama_kayitlari (guncellenme desc)
  where vektor is null;

-- ---------------------------------------------------------------------------
-- Kayıtları kaynağıyla eşitleyen tetikleyiciler
--
-- security definer gerekçesi: tabloya kullanıcının yazma yetkisi yoktur. Yalnızca
-- tetiklendikleri satırın kendi metnini yazarlar.
-- ---------------------------------------------------------------------------

-- Firmanın aranan metinleri. Tanıtım cümlelere bölünür: "tabla üretiyoruz" ile
-- "ayda 2.500 adet" ayrı aransın, önerinin nedeni de tek cümle olsun. En fazla 20 cümle.
create function public.firma_metinleri(p_aciklama text, p_yetenekler text[])
returns table (tur text, metin text)
language sql
immutable
set search_path = ''
as $$
  select distinct s.tur, s.metin
  from (
    select 'yetenek' as tur, btrim(left(y.ad, 300)) as metin
    from unnest(p_yetenekler) as y (ad)
    union all
    select 'tanitim', c.metin
    from (
      select btrim(left(t.cumle, 300)) as metin
      from regexp_split_to_table(p_aciklama, '(?<=[.!?])\s+|\n+') with ordinality as t (cumle, sira)
      where t.cumle ~ '[[:alpha:]]{2}'
      order by t.sira limit 20
    ) as c
  ) as s
  where char_length(s.metin) >= 2;
$$;

create function public.firma_arama_kayitlari()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.arama_kayitlari k
  where k.firma_id = new.id
    and not exists (
      select 1 from public.firma_metinleri(new.aciklama, new.yetenekler) m
      where m.tur = k.tur and m.metin = k.metin);
  insert into public.arama_kayitlari (tur, firma_id, metin)
  select m.tur, new.id, m.metin from public.firma_metinleri(new.aciklama, new.yetenekler) m
  on conflict on constraint arama_kayitlari_firma_tekil do nothing;
  return null;
end;
$$;

create trigger firmalar_arama_ekle after insert on public.firmalar
  for each row execute function public.firma_arama_kayitlari();
create trigger firmalar_arama_guncelle after update of aciklama, yetenekler on public.firmalar
  for each row when (old.aciklama is distinct from new.aciklama
                     or old.yetenekler is distinct from new.yetenekler)
  execute function public.firma_arama_kayitlari();

create function public.urun_arama_kaydi()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.arama_kayitlari as k (tur, stok_urunu_id, metin)
  values ('urun', new.id, btrim(new.ad || '. ' || left(new.aciklama, 500)))
  on conflict on constraint arama_kayitlari_urun_tekil
    do update set metin = excluded.metin, vektor = null where k.metin <> excluded.metin;
  return null;
end;
$$;

create trigger stok_urunleri_arama_ekle after insert on public.stok_urunleri
  for each row execute function public.urun_arama_kaydi();
create trigger stok_urunleri_arama_guncelle after update of ad, aciklama on public.stok_urunleri
  for each row when (old.ad <> new.ad or old.aciklama <> new.aciklama)
  execute function public.urun_arama_kaydi();

-- Parçanın metnine ilanın başlığı da girer: "Ana gövde" tek başına bir şey anlatmaz.
create function public.parca_kaydini_yaz(p_parca public.gonderi_parcalari, p_baslik text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.arama_kayitlari as k (tur, parca_id, metin)
  values ('parca', p_parca.id,
          p_parca.ad || '. ' || coalesce(p_parca.aciklama || E'\n', '') || 'Ürün: ' || p_baslik)
  on conflict on constraint arama_kayitlari_parca_tekil
    do update set metin = excluded.metin, vektor = null where k.metin <> excluded.metin;
$$;

create function public.parca_arama_kaydi()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.parca_kaydini_yaz(new, g.baslik)
  from public.gonderiler g where g.id = new.gonderi_id;
  return null;
end;
$$;

create trigger gonderi_parcalari_arama_ekle after insert on public.gonderi_parcalari
  for each row execute function public.parca_arama_kaydi();
create trigger gonderi_parcalari_arama_guncelle after update of ad, aciklama on public.gonderi_parcalari
  for each row when (old.ad <> new.ad or old.aciklama is distinct from new.aciklama)
  execute function public.parca_arama_kaydi();

-- Stok ilanı bir talep değildir; ürünü zaten katalogdan aranır.
create function public.gonderi_arama_kaydi()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.arama_kayitlari as k (tur, gonderi_id, metin)
  values ('talep', new.id, btrim(new.baslik || '. ' || left(new.aciklama, 500)))
  on conflict on constraint arama_kayitlari_gonderi_tekil
    do update set metin = excluded.metin, vektor = null where k.metin <> excluded.metin;
  if tg_op = 'UPDATE' and old.baslik <> new.baslik then
    perform public.parca_kaydini_yaz(p, new.baslik)
    from public.gonderi_parcalari p where p.gonderi_id = new.id;
  end if;
  return null;
end;
$$;

create trigger gonderiler_arama_ekle after insert on public.gonderiler
  for each row when (new.tur <> 'stok_ilani') execute function public.gonderi_arama_kaydi();
create trigger gonderiler_arama_guncelle after update of baslik, aciklama on public.gonderiler
  for each row when (new.tur <> 'stok_ilani'
                     and (old.baslik <> new.baslik or old.aciklama <> new.aciklama))
  execute function public.gonderi_arama_kaydi();

-- Geçişten önce yazılmış kayıtlar.
insert into public.arama_kayitlari (tur, firma_id, metin)
select m.tur, f.id, m.metin
from public.firmalar f cross join lateral public.firma_metinleri(f.aciklama, f.yetenekler) m;
insert into public.arama_kayitlari (tur, stok_urunu_id, metin)
select 'urun', s.id, btrim(s.ad || '. ' || left(s.aciklama, 500)) from public.stok_urunleri s;
insert into public.arama_kayitlari (tur, gonderi_id, metin)
select 'talep', g.id, btrim(g.baslik || '. ' || left(g.aciklama, 500))
from public.gonderiler g where g.tur <> 'stok_ilani';
select public.parca_kaydini_yaz(p, g.baslik)
from public.gonderi_parcalari p join public.gonderiler g on g.id = p.gonderi_id;

-- ---------------------------------------------------------------------------
-- Vektörlerin yazılması (yalnızca sunucu)
-- ---------------------------------------------------------------------------
create function public.vektor_bekleyenler(p_sinir integer)
returns table (id uuid, tur text, metin text)
language sql
stable
set search_path = ''
as $$
  select k.id, k.tur, k.metin from public.arama_kayitlari k
  where k.vektor is null
  order by k.guncellenme desc
  limit least(p_sinir, 200);
$$;

-- p_kayitlar: [{ "id", "metin", "vektor": "[…]" }]. Hesap sürerken metni değişen
-- kayda eski metnin vektörü yazılmaz.
create function public.vektorleri_yaz(p_kayitlar jsonb)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_sayi integer;
begin
  update public.arama_kayitlari k
  set vektor = (y.oge ->> 'vektor')::extensions.vector(768)
  from jsonb_array_elements(p_kayitlar) as y (oge)
  where k.id = (y.oge ->> 'id')::uuid and k.metin = y.oge ->> 'metin' and k.vektor is null;
  get diagnostics v_sayi = row_count;
  return v_sayi;
end;
$$;

-- ---------------------------------------------------------------------------
-- Eşleştirme
-- ---------------------------------------------------------------------------

-- Aranan metnin anlam taşıyan ilk 12 sözcüğü. Uzun sözcüğün son iki harfi atılır:
-- "tulumu", "tulumlar" ile; "elektrikli", "elektrik" ile eşleşsin.
create function public.arama_kokleri(p_metin text)
returns table (kok tsquery)
language sql
immutable
set search_path = ''
as $$
  select distinct format('(''%s'':* | ''%s'':*)', s.turkce, s.duz)::tsquery
  from (
    select
      left(a.turkce, greatest(4, char_length(a.turkce) - case when char_length(a.turkce) > 5 then 2 else 0 end)) as turkce,
      left(a.duz, greatest(4, char_length(a.duz) - case when char_length(a.duz) > 5 then 2 else 0 end)) as duz
    from public.arama_sozcukleri(left(p_metin, 600)) with ordinality as a (turkce, duz, sira)
    where (char_length(a.turkce) > 2 or a.turkce ~ '[0-9]')
      and a.turkce <> all (array[
        'için','ile','bir','bunu','şunu','bizim','bize','olan','gibi','daha','çok','her','var','yok',
        'adet','tane','ürün','ürünü','ürünler','malzeme','malzemesi','üretim','üretimi','yöntemi',
        'üreten','üretici','üretiyoruz','ürettirmek','yapan','yapıyoruz','yaptırmak','yaptıracağız',
        'satan','satın','almak','alım','alımı','toptan','toptancı','firma','arıyorum','arıyoruz',
        'istiyorum','istiyoruz','lazım','gerekiyor','benzeri','benzerini'])
    order by a.sira limit 12
  ) as s;
$$;

-- Vektör benzerliği bu değerin altındaysa kayıt ilgisiz sayılır. Değer, seçilen
-- modelle ölçülmüştür (docs/DEGERLENDIRME.md); model değişirse yeniden ölçülür.
-- "Seri üretim", "Özel tasarım" gibi yetenekler her işe biraz benzer; tek başına
-- öneri nedeni olmaları için daha yüksek benzerlik aranır.
create function public.eslesme_esigi(p_tur text)
returns real
language sql
immutable
set search_path = ''
as $$ select case p_tur when 'yetenek' then 0.55 else 0.34 end::real $$;

-- Kayıt p_ben kullanıcısına önerilebilir mi? Gizli ilan burada elenir: koşullar
-- "gonderiler" ve "stok_urunleri" okuma kurallarıyla aynıdır. O kurallar değişirse
-- bu işlev de değişir.
--   Satıcı tarafı: askıda olmayan, p_roller rollerinden birini taşıyan başka firma.
--     Tanıtımı ve yetenekleri, toptancının ayrıca aktif ürünleri aranır.
--   Talep tarafı: p_ben'in rolüne uyan, görebildiği, kendisinin olmayan ve daha
--     teklif vermediği yayındaki talep.
create function public.kayit_onerilebilir(
  p_kayit public.arama_kayitlari, p_ben uuid, p_roller public.rol[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case when p_kayit.tur in ('talep', 'parca') then exists (
    select 1
    from public.gonderiler g
    where g.id = coalesce(
        p_kayit.gonderi_id,
        (select p.gonderi_id from public.gonderi_parcalari p where p.id = p_kayit.parca_id))
      and g.durum = 'yayinda'
      and not g.sahip_askida
      and g.sahip_id <> p_ben
      and (g.gorunurluk = 'herkes'
           or exists (select 1 from public.firmalar f where f.sahip_id = p_ben and f.dogrulandi))
      and ((g.tur = 'uretim_talebi' and 'uretici' = any (p_roller))
           or (g.tur = 'toptan_alim' and 'toptanci' = any (p_roller)))
      and not exists (
        select 1 from public.teklifler t
        where t.gonderi_id = g.id and t.veren_id = p_ben and t.durum in ('beklemede', 'kabul'))
  ) when p_kayit.tur = 'urun' then 'toptanci' = any (p_roller) and exists (
    select 1
    from public.stok_urunleri s
    join public.firmalar f on f.sahip_id = s.sahip_id
    where s.id = p_kayit.stok_urunu_id and s.aktif and not s.sahip_askida and s.sahip_id <> p_ben
  ) else exists (
    select 1
    from public.firmalar f
    join public.profiller pr on pr.id = f.sahip_id
    where f.id = p_kayit.firma_id
      and f.sahip_id <> p_ben
      and pr.askiya_alinma is null
      and exists (
        select 1 from public.kullanici_rolleri r
        where r.kullanici_id = f.sahip_id and r.rol = any (p_roller))
  ) end;
$$;

-- Vektör ve metin aramasını birleştirir. Puan = benzerlik + 0,15 × geçen sözcük
-- oranı. Eşiğin altındaki kayıt yalnızca aranan sözcüklerin hepsi geçiyorsa kalır.
-- Vektör yoksa (servis kapalı ya da kayıt yeni) sözcüklerin en az üçte biri,
-- yetenekte hepsi aranır.
-- İstemciye kapalıdır; görünürlüğü p_ben için denetler.
create function public.kayit_eslestir(
  p_metin text, p_vektor extensions.vector, p_talep boolean, p_ben uuid,
  p_roller public.rol[], p_sinir integer
)
returns table (kayit_id uuid, benzerlik real, metin_orani real, puan real)
language plpgsql
stable
security definer
set search_path = ''
-- Elenen kayıtların yerine dizinden yenileri okunur; sonuç eksik kalmaz.
set hnsw.iterative_scan = 'strict_order'
as $$
declare
  v_kokler tsquery[] := array(select k.kok from public.arama_kokleri(p_metin) k);
  v_herhangi tsquery;
  v_yakin uuid[] := '{}';
  v_sozcuk uuid[] := '{}';
begin
  select string_agg(k::text, ' | ')::tsquery into v_herhangi from unnest(v_kokler) k;

  -- Dizin koşulları sabit yazılır; kısmi dizin ancak böyle kullanılır.
  if p_vektor is not null and p_talep then
    v_yakin := array(
      select k.id from public.arama_kayitlari k
      where k.tur in ('talep', 'parca') and k.vektor is not null
        and public.kayit_onerilebilir(k, p_ben, p_roller)
      order by k.vektor operator(extensions.<=>) p_vektor limit p_sinir);
  elsif p_vektor is not null then
    v_yakin := array(
      select k.id from public.arama_kayitlari k
      where k.tur in ('tanitim', 'yetenek', 'urun') and k.vektor is not null
        and public.kayit_onerilebilir(k, p_ben, p_roller)
      order by k.vektor operator(extensions.<=>) p_vektor limit p_sinir);
  end if;

  if v_herhangi is not null then
    v_sozcuk := array(
      select s.id
      from (
        select k as kayit, k.id,
               (select count(*) from unnest(v_kokler) q (kok)
                where public.arama_vektoru(k.metin) @@ q.kok) as gecen
        from public.arama_kayitlari k
        where public.arama_vektoru(k.metin) @@ v_herhangi
          and (k.tur in ('talep', 'parca')) = p_talep
        order by gecen desc, k.id limit 500
      ) as s
      where public.kayit_onerilebilir(s.kayit, p_ben, p_roller)
      order by s.gecen desc, s.id limit p_sinir);
  end if;

  return query
  select a.id, a.yakinlik, a.oran, (coalesce(a.yakinlik, 0) + 0.15 * a.oran)::real
  from (
    select k.id, k.tur,
      (1 - (k.vektor operator(extensions.<=>) p_vektor))::real as yakinlik,
      coalesce((select avg((public.arama_vektoru(k.metin) @@ q.kok)::integer)
                from unnest(v_kokler) q (kok)), 0)::real as oran
    from public.arama_kayitlari k
    where k.id = any (v_yakin || v_sozcuk)
  ) as a
  where a.oran >= 1
     or case when a.yakinlik is null then a.oran >= 0.33 and a.tur <> 'yetenek'
             else a.yakinlik >= public.eslesme_esigi(a.tur) end;
end;
$$;

-- "Bunu üreten ya da benzerini satan var mı?" Firma başına en iyi eşleşme döner.
-- Dönen her bilgi (tanıtım, yetenek, ürün adı) herkese açıktır; uygulama firmaları
-- ayrıca RLS altında okur. p_vektor boşsa yalnızca sözcükler aranır. En iyi eşleşmenin
-- puanının 0,65 katına ulaşamayan firma elenir: güçlü bir eşleşme varken zayıfı yanıltır.
create function public.firma_ara(
  p_metin text, p_vektor extensions.vector default null,
  p_roller public.rol[] default '{uretici,toptanci}', p_sinir integer default 10
)
returns table (
  firma_id uuid, stok_urunu_id uuid, kaynak text, eslesen text,
  benzerlik real, metin_orani real, puan real
)
language sql
stable
security definer
set search_path = ''
as $$
  select t.firma_id, t.stok_urunu_id, t.kaynak, t.eslesen, t.benzerlik, t.metin_orani, t.puan
  from (select b.*, max(b.puan) over () as en_iyi from (
    select distinct on (f.id)
      f.id, k.stok_urunu_id, k.tur, coalesce(s.ad, k.metin), e.benzerlik, e.metin_orani, e.puan
    from public.kayit_eslestir(
      left(p_metin, 2000), p_vektor, false,
      coalesce((select auth.uid()), '00000000-0000-0000-0000-000000000000'),
      p_roller, 100) e
    join public.arama_kayitlari k on k.id = e.kayit_id
    left join public.stok_urunleri s on s.id = k.stok_urunu_id
    join public.firmalar f on f.id = k.firma_id or f.sahip_id = s.sahip_id
    order by f.id, e.puan desc, k.id
  ) as b (firma_id, stok_urunu_id, kaynak, eslesen, benzerlik, metin_orani, puan)) as t
  where t.puan >= 0.65 * t.en_iyi
  order by t.puan desc, t.firma_id
  limit greatest(1, least(p_sinir, 20));
$$;

-- İlan sahibine, talebin her parçası için uygun firmalar; parçası yoksa talebin
-- tamamı için. Eşleşme çıkmayan kapsam da firması boş bir satırla döner.
-- `hazir`: kapsamın vektörü hesaplandı mı.
create function public.talep_onerileri(p_gonderi_id uuid, p_sinir integer default 5)
returns table (
  parca_id uuid, hazir boolean, firma_id uuid, stok_urunu_id uuid, kaynak text,
  eslesen text, benzerlik real, metin_orani real, puan real
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, k.vektor is not null, o.firma_id, o.stok_urunu_id, o.kaynak,
         o.eslesen, o.benzerlik, o.metin_orani, o.puan
  from public.gonderiler g
  left join public.gonderi_parcalari p on p.gonderi_id = g.id
  join public.arama_kayitlari k
    on k.parca_id = p.id or (p.id is null and k.gonderi_id = g.id)
  left join lateral public.firma_ara(
    case when p.id is null then g.baslik else p.ad || ' ' || coalesce(p.aciklama, '') end,
    k.vektor,
    case g.tur when 'toptan_alim' then '{toptanci}' else '{uretici}' end::public.rol[],
    p_sinir
  ) o on true
  where g.id = p_gonderi_id
    and g.sahip_id = (select auth.uid())
    and g.durum = 'yayinda'
    and g.tur <> 'stok_ilani'
  order by p.sira nulls first, p.id, o.puan desc nulls last, o.firma_id;
$$;

-- Oturumdaki üretici ya da toptancının tanıtımına, yeteneklerine ve ürünlerine uyan
-- açık talepler. Talep başına en iyi eşleşme; `benim` kullanıcının kendi metnidir.
-- Zayıf eşleşmeler firma_ara() ile aynı orana göre elenir.
create function public.uygun_talepler(p_sinir integer default 20)
returns table (
  gonderi_id uuid, parca_id uuid, parca_adi text, kaynak text, benim text,
  benzerlik real, metin_orani real, puan real
)
language sql
stable
security definer
set search_path = ''
as $$
  with ben as (
    select (select auth.uid()) as id,
           array(select r.rol from public.kullanici_rolleri r
                 where r.kullanici_id = (select auth.uid())
                   and r.rol in ('uretici', 'toptanci')) as roller
  ), kayitlarim as (
    select k.tur, k.vektor, coalesce(s.ad, k.metin) as ad
    from public.arama_kayitlari k
    left join public.stok_urunleri s on s.id = k.stok_urunu_id
    where k.firma_id in (select f.id from public.firmalar f where f.sahip_id = (select auth.uid()))
       or (s.sahip_id = (select auth.uid()) and s.aktif)
    order by k.guncellenme desc, k.id limit 100
  )
  select t.gonderi_id, t.parca_id, t.parca_adi, t.kaynak, t.benim, t.benzerlik, t.metin_orani, t.puan
  from (select b.*, max(b.puan) over () as en_iyi from (
    select distinct on (coalesce(h.gonderi_id, p.gonderi_id))
      coalesce(h.gonderi_id, p.gonderi_id), p.id, p.ad, k.tur, k.ad,
      e.benzerlik, e.metin_orani, e.puan
    from ben
    cross join kayitlarim k
    cross join lateral public.kayit_eslestir(k.ad, k.vektor, true, ben.id, ben.roller, 30) e
    join public.arama_kayitlari h on h.id = e.kayit_id
    left join public.gonderi_parcalari p on p.id = h.parca_id
    where cardinality(ben.roller) > 0
      and (k.tur <> 'yetenek' or e.benzerlik >= public.eslesme_esigi('yetenek'))
    order by coalesce(h.gonderi_id, p.gonderi_id), e.puan desc, h.id
  ) as b (gonderi_id, parca_id, parca_adi, kaynak, benim, benzerlik, metin_orani, puan)) as t
  where t.puan >= 0.65 * t.en_iyi
  order by t.puan desc, t.gonderi_id
  limit greatest(1, least(p_sinir, 50));
$$;

revoke execute on function
  public.firma_metinleri(text, text[]),
  public.firma_arama_kayitlari(), public.urun_arama_kaydi(), public.parca_arama_kaydi(),
  public.gonderi_arama_kaydi(), public.parca_kaydini_yaz(public.gonderi_parcalari, text),
  public.vektor_bekleyenler(integer), public.vektorleri_yaz(jsonb),
  public.arama_kokleri(text), public.eslesme_esigi(text),
  public.kayit_onerilebilir(public.arama_kayitlari, uuid, public.rol[]),
  public.kayit_eslestir(text, extensions.vector, boolean, uuid, public.rol[], integer),
  public.firma_ara(text, extensions.vector, public.rol[], integer),
  public.talep_onerileri(uuid, integer), public.uygun_talepler(integer)
from public, anon, authenticated;
grant execute on function
  public.vektor_bekleyenler(integer), public.vektorleri_yaz(jsonb)
to service_role;
grant execute on function
  public.firma_ara(text, extensions.vector, public.rol[], integer),
  public.talep_onerileri(uuid, integer), public.uygun_talepler(integer)
to authenticated, service_role;
