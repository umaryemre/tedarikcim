-- Faz 2 · 1/6: Numaralandırılmış türler ve ortak tetikleyici işlevleri.
-- Türkçe etiketler: src/lib/etiketler.ts

create type public.rol as enum ('alici', 'uretici', 'toptanci', 'yonetici');

create type public.gonderi_turu as enum ('uretim_talebi', 'toptan_alim', 'stok_ilani');

create type public.gorunurluk as enum ('herkes', 'dogrulanmis');

create type public.gonderi_durumu as enum ('yayinda', 'kapandi', 'kaldirildi');

create type public.teklif_durumu as enum ('beklemede', 'kabul', 'ret', 'geri_cekildi', 'suresi_doldu');

create type public.anlasma_durumu as enum (
  'anlasildi',
  'kapora_gonderildi',
  'kapora_onaylandi',
  'numune_gonderildi',
  'numune_onaylandi',
  'uretimde',
  'teslim_edildi',
  'tamamlandi',
  'iptal',
  'itirazda'
);

create type public.basvuru_durumu as enum ('beklemede', 'onaylandi', 'reddedildi');

create type public.itiraz_durumu as enum ('acik', 'yanitlandi', 'karara_baglandi');

-- Değişen satırda guncellenme sütununu tazeler. Çağıranın yetkisiyle çalışır.
create function public.guncellenme_ayarla()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.guncellenme := now();
  return new;
end;
$$;

-- Değişmez kayıt tabloları (anlasma_olaylari, islem_kaydi) için:
-- doğrudan güncelleme ve silme, service_role dahil herkese kapalıdır.
-- Tek istisna: üst kaydın (anlaşmanın) silinmesiyle zincirleme gelen silme
-- (iç içe tetikleyici); anlaşmayı yalnızca service_role silebilir.
create function public.degistirilemez()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then
    return old;
  end if;
  raise exception 'Bu kayıt değiştirilemez ve silinemez.'
    using errcode = '42501';
end;
$$;

revoke execute on function public.guncellenme_ayarla() from public, anon, authenticated;
revoke execute on function public.degistirilemez() from public, anon, authenticated;
