-- Faz 5: Arama, filtre ve toptan stok kataloğu. Türkçe arama işlevleri ve metin
-- dizini, akış filtre dizinleri, katalog dizinleri, fiyat kademesi kuralı ve
-- ürünü kademeleriyle tek işlemde yazan işlev.

-- ---------------------------------------------------------------------------
-- Türkçe arama
--
-- Metin sözcüklere ayrılır, aranan sözcük sözcük başından eşleşir ("tulum",
-- "tulumu" bulur). Küçük harfe çevirme Türkçedir: İ→i, I→ı. Tek başına bu,
-- "IP65" ya da "DIN" gibi yazımları "ip65" ile eşleştirmez; bu yüzden içinde I
-- geçen sözcük bir de I→i ile saklanır. "kil" araması "kıl" bulmaz.
-- Şapkalı harf (kâğıt, kağıt) ve bileşik/ayrık Unicode yazımı fark etmez.
-- ---------------------------------------------------------------------------
create function public.arama_sozcukleri(p_metin text)
returns table (turkce text, duz text)
language sql
immutable
parallel safe
set search_path = ''
as $$
  select
    left(replace(lower(translate(s.sozcuk, 'İI', 'iı')), U&'\0307', ''), 60),
    left(replace(lower(translate(s.sozcuk, 'İI', 'ii')), U&'\0307', ''), 60)
  from regexp_split_to_table(
    translate(normalize(p_metin, NFC), 'âîûÂÎÛ', 'aiuAİU'),
    U&'[^[:alnum:]\0307]+'
  ) as s (sozcuk)
  where s.sozcuk ~ '[[:alnum:]]';
$$;

create function public.arama_vektoru(p_metin text)
returns tsvector
language sql
immutable
parallel safe
set search_path = ''
as $$
  select array_to_tsvector(coalesce(array_agg(distinct b.bicim), '{}'))
  from public.arama_sozcukleri(p_metin) as s
  cross join lateral (values (s.turkce), (s.duz)) as b (bicim);
$$;

-- Bütün sözcükler aranır (VE). Sözcükler yalnızca harf ve rakam içerdiği için
-- tırnak içine alınması yeterlidir. Aranacak sözcük yoksa null döner.
create function public.arama_sorgusu(p_metin text)
returns tsquery
language sql
immutable
parallel safe
set search_path = ''
as $$
  select string_agg(format('(''%s'':* | ''%s'':*)', s.turkce, s.duz), ' & ')::tsquery
  from (select * from public.arama_sozcukleri(left(p_metin, 100)) limit 10) as s;
$$;

create index gonderiler_arama_idx on public.gonderiler
  using gin (public.arama_vektoru(baslik || ' ' || aciklama))
  where durum = 'yayinda';

-- Metin dizinini kullanan iç işlev. RLS altında `@@` işleci dizine inemez
-- (leakproof değildir), bu yüzden security definer'dır. Yalnızca kimlik döndürür
-- ve "gonderiler: ... okur" kurallarındaki görünürlük koşulunu kendisi uygular:
-- doğrudan çağıran da göremeyeceği ilanın varlığını öğrenemez.
create function public.gonderi_ara_kimlikler(p_metin text)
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
      and (g.gorunurluk = 'herkes' or v_hepsi or g.sahip_id = (select auth.uid()));
end;
$$;

-- Uygulamanın çağırdığı arama. Çağıranın yetkisiyle çalışır: dönen satırlar ve
-- sayıları yeniden RLS'ten geçer.
create function public.gonderi_ara(p_metin text)
returns setof public.gonderiler
language sql
stable
set search_path = ''
as $$
  select g.* from public.gonderiler g
  where g.id in (select public.gonderi_ara_kimlikler(p_metin));
$$;

-- Dizin ifadesi, ilanı yazan kullanıcının yetkisiyle hesaplanır.
revoke execute on function
  public.arama_sozcukleri(text), public.arama_vektoru(text), public.arama_sorgusu(text),
  public.gonderi_ara_kimlikler(text), public.gonderi_ara(text)
from public;
grant execute on function
  public.arama_sozcukleri(text), public.arama_vektoru(text), public.arama_sorgusu(text),
  public.gonderi_ara_kimlikler(text), public.gonderi_ara(text)
to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Akış filtre dizinleri: tür, kategori ya da ikisi birlikte; hepsi tarih ve
-- kimlik sırasıyla. Faz 2'deki (durum, tür) dizini kimliği ters sırada taşıyordu.
-- ---------------------------------------------------------------------------
drop index public.gonderiler_akis_idx;
create index gonderiler_akis_tur_idx
  on public.gonderiler (tur, olusturulma desc, id desc) where durum = 'yayinda';
create index gonderiler_akis_kategori_idx
  on public.gonderiler (kategori_id, olusturulma desc, id desc) where durum = 'yayinda';
create index gonderiler_akis_tur_kategori_idx
  on public.gonderiler (tur, kategori_id, olusturulma desc, id desc) where durum = 'yayinda';

-- ---------------------------------------------------------------------------
-- Katalog dizinleri
-- ---------------------------------------------------------------------------
drop index public.stok_urunleri_liste_idx;
create index stok_urunleri_liste_idx
  on public.stok_urunleri (olusturulma desc, id desc) where aktif;
drop index public.stok_urunleri_sahip_idx;
create index stok_urunleri_sahip_idx
  on public.stok_urunleri (sahip_id, olusturulma desc, id desc);

-- Görsel yolu yalnızca ürün sahibinin klasörünü gösterebilir.
alter table public.stok_urunleri
  add constraint stok_urunleri_gorsel_yolu_bicim check (
    gorsel_yolu ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$'
    and starts_with(gorsel_yolu, sahip_id::text || '/')
  );

-- Katalog kartında toptancının adı ve rozeti tek sorguda gelsin (bkz. Faz 4, ilan).
create function public.firma(public.stok_urunleri)
returns setof public.firmalar
rows 1
language sql
stable
set search_path = ''
as $$
  select f.* from public.firmalar f where f.sahip_id = $1.sahip_id;
$$;

revoke execute on function public.firma(public.stok_urunleri) from public;
grant execute on function public.firma(public.stok_urunleri) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Fiyat kademesi kuralı: adet arttıkça birim fiyat artamaz.
--
-- Kademe yalnızca başladığı adedi taşır ve ürün içinde tekildir; aralık bir
-- sonraki kademede bittiği için çakışma olamaz. Kural işlem sonunda denetlenir,
-- kademeler herhangi bir sırayla yazılabilir. Kilit, aynı ürüne eşzamanlı yazan
-- iki işlemin kuralı birlikte bozmasını önler.
-- ---------------------------------------------------------------------------
create function public.fiyat_kademelerini_denetle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('kademe:' || new.stok_urunu_id::text, 0));
  if exists (
    select 1 from (
      select k.birim_fiyat_kurus as fiyat,
             lag(k.birim_fiyat_kurus) over (order by k.en_az_adet) as onceki
      from public.fiyat_kademeleri k
      where k.stok_urunu_id = new.stok_urunu_id
    ) as s
    where s.fiyat > s.onceki
  ) then
    raise exception 'new row violates check constraint "fiyat_kademeleri_fiyat_artamaz"'
      using errcode = '23514', constraint = 'fiyat_kademeleri_fiyat_artamaz';
  end if;
  return null;
end;
$$;

revoke execute on function public.fiyat_kademelerini_denetle() from public, anon, authenticated;

create constraint trigger fiyat_kademeleri_sira
  after insert or update on public.fiyat_kademeleri
  deferrable initially deferred
  for each row execute function public.fiyat_kademelerini_denetle();

-- ---------------------------------------------------------------------------
-- Ürünü fiyat kademeleriyle tek işlemde yazar; p_id boşsa yeni ürün açar.
-- Çağıranın yetkisiyle çalışır, rolü ve sahipliği RLS denetler.
-- p_kademeler: [{ "en_az_adet", "birim_fiyat_kurus" }]; ilk kademenin adedi en az
-- sipariş adedidir.
-- ---------------------------------------------------------------------------
create function public.stok_urunu_kaydet(
  p_ad text,
  p_aciklama text,
  p_kategori_id uuid,
  p_birim text,
  p_stok_adedi integer,
  p_kademeler jsonb,
  p_gorsel_yolu text default null,
  p_id uuid default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := p_id;
begin
  if jsonb_typeof(p_kademeler) <> 'array'
    or jsonb_array_length(p_kademeler) not between 1 and 10 then
    raise exception 'new row violates check constraint "fiyat_kademeleri_sayi"'
      using errcode = '23514', constraint = 'fiyat_kademeleri_sayi';
  end if;

  if p_id is null then
    insert into public.stok_urunleri (
      sahip_id, ad, aciklama, kategori_id, birim, stok_adedi, gorsel_yolu
    ) values (
      (select auth.uid()), p_ad, p_aciklama, p_kategori_id, p_birim, p_stok_adedi, p_gorsel_yolu
    ) returning id into v_id;
  else
    update public.stok_urunleri
    set ad = p_ad, aciklama = p_aciklama, kategori_id = p_kategori_id, birim = p_birim,
        stok_adedi = p_stok_adedi, gorsel_yolu = p_gorsel_yolu
    where id = p_id and sahip_id = (select auth.uid());
    if not found then
      raise exception 'Ürün bulunamadı ya da düzenleme yetkisi yok.' using errcode = '42501';
    end if;
    delete from public.fiyat_kademeleri where stok_urunu_id = p_id;
  end if;

  insert into public.fiyat_kademeleri (stok_urunu_id, en_az_adet, birim_fiyat_kurus)
  select v_id, (k.oge ->> 'en_az_adet')::integer, (k.oge ->> 'birim_fiyat_kurus')::bigint
  from jsonb_array_elements(p_kademeler) as k (oge);

  return v_id;
end;
$$;

revoke execute on function public.stok_urunu_kaydet(
  text, text, uuid, text, integer, jsonb, text, uuid
) from public, anon;
grant execute on function public.stok_urunu_kaydet(
  text, text, uuid, text, integer, jsonb, text, uuid
) to authenticated;
