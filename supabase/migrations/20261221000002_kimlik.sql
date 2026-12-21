-- Faz 2 · 2/6: Kimlik tabloları, işlem kaydı ve yetki yardımcıları.
--
-- Yetki düzeni (her tabloda aynı):
--   1. RLS açıkça açılır; yerelde yeni tablo RLS kapalı gelir.
--   2. anon ve authenticated rollerinden her şey geri alınır, yalnızca gereken
--      komut ve sütunlar tek tek verilir. Sütun yetkisi, kullanıcının rol,
--      doğrulanma ya da puan gibi alanları yazmasını RLS'den önce engeller.
--   3. service_role sunucu işlemleri içindir; RLS'yi aşar.

-- ---------------------------------------------------------------------------
-- profiller
-- ---------------------------------------------------------------------------
create table public.profiller (
  id uuid primary key references auth.users (id) on delete cascade,
  ad_soyad text not null default ''
    constraint profiller_ad_soyad_uzunluk check (char_length(ad_soyad) <= 120),
  telefon text
    constraint profiller_telefon_bicim check (telefon ~ '^\+?[0-9 ]{10,16}$'),
  olusturulma timestamptz not null default now(),
  guncellenme timestamptz not null default now()
);

create trigger profiller_guncellenme before update on public.profiller
  for each row execute function public.guncellenme_ayarla();

-- ---------------------------------------------------------------------------
-- kullanici_rolleri
-- ---------------------------------------------------------------------------
create table public.kullanici_rolleri (
  id uuid primary key default gen_random_uuid(),
  kullanici_id uuid not null references public.profiller (id) on delete cascade,
  rol public.rol not null,
  olusturulma timestamptz not null default now(),
  constraint kullanici_rolleri_tekil unique (kullanici_id, rol)
);
-- kullanici_id dizini: kullanici_rolleri_tekil (ilk sütun).

-- ---------------------------------------------------------------------------
-- firmalar
-- ---------------------------------------------------------------------------
create table public.firmalar (
  id uuid primary key default gen_random_uuid(),
  sahip_id uuid not null references public.profiller (id) on delete cascade,
  ad text not null
    constraint firmalar_ad_uzunluk check (char_length(ad) between 2 and 160),
  sehir text not null
    constraint firmalar_sehir_uzunluk check (char_length(sehir) between 2 and 40),
  ilce text
    constraint firmalar_ilce_uzunluk check (char_length(ilce) <= 60),
  aciklama text
    constraint firmalar_aciklama_uzunluk check (char_length(aciklama) <= 2000),
  yetenekler text[] not null default '{}'
    constraint firmalar_yetenekler_sayi check (cardinality(yetenekler) <= 30),
  kapora_orani smallint not null default 30
    constraint firmalar_kapora_orani_gecerli check (kapora_orani in (10, 30, 50)),
  dogrulandi boolean not null default false,
  dogrulanma timestamptz,
  puan_ortalamasi numeric(3, 2) not null default 0
    constraint firmalar_puan_ortalamasi_aralik check (puan_ortalamasi between 0 and 5),
  puan_sayisi integer not null default 0
    constraint firmalar_puan_sayisi_pozitif check (puan_sayisi >= 0),
  tamamlanan_is_sayisi integer not null default 0
    constraint firmalar_tamamlanan_is_pozitif check (tamamlanan_is_sayisi >= 0),
  olusturulma timestamptz not null default now(),
  guncellenme timestamptz not null default now(),
  constraint firmalar_sahip_tekil unique (sahip_id)
);

create index firmalar_sehir_idx on public.firmalar (sehir);

create trigger firmalar_guncellenme before update on public.firmalar
  for each row execute function public.guncellenme_ayarla();

-- ---------------------------------------------------------------------------
-- dogrulama_basvurulari (vergi numarası burada tutulur, herkese açık firmada değil)
-- ---------------------------------------------------------------------------
create table public.dogrulama_basvurulari (
  id uuid primary key default gen_random_uuid(),
  firma_id uuid not null references public.firmalar (id) on delete cascade,
  basvuran_id uuid not null references public.profiller (id) on delete cascade,
  vergi_no text not null
    constraint dogrulama_basvurulari_vergi_no_bicim check (vergi_no ~ '^[0-9]{10,11}$'),
  vergi_dairesi text not null
    constraint dogrulama_basvurulari_vergi_dairesi_uzunluk check (char_length(vergi_dairesi) between 2 and 80),
  levha_yolu text not null
    constraint dogrulama_basvurulari_levha_yolu_uzunluk check (char_length(levha_yolu) between 1 and 300),
  durum public.basvuru_durumu not null default 'beklemede',
  ret_gerekcesi text
    constraint dogrulama_basvurulari_ret_gerekcesi_uzunluk check (char_length(ret_gerekcesi) <= 1000),
  inceleyen_id uuid references public.profiller (id) on delete set null,
  karar_zamani timestamptz,
  olusturulma timestamptz not null default now(),
  guncellenme timestamptz not null default now(),
  constraint dogrulama_basvurulari_ret_gerekcesi_gerekli
    check (durum <> 'reddedildi' or ret_gerekcesi is not null)
);

create unique index dogrulama_basvurulari_bekleyen_tekil
  on public.dogrulama_basvurulari (firma_id) where durum = 'beklemede';
create index dogrulama_basvurulari_basvuran_idx on public.dogrulama_basvurulari (basvuran_id);
create index dogrulama_basvurulari_durum_idx on public.dogrulama_basvurulari (durum, olusturulma);
create index dogrulama_basvurulari_inceleyen_idx on public.dogrulama_basvurulari (inceleyen_id);

create trigger dogrulama_basvurulari_guncellenme before update on public.dogrulama_basvurulari
  for each row execute function public.guncellenme_ayarla();

-- ---------------------------------------------------------------------------
-- islem_kaydi (değişmez)
-- ---------------------------------------------------------------------------
create table public.islem_kaydi (
  id uuid primary key default gen_random_uuid(),
  -- Yabancı anahtar yoktur: değişmez kayıt, hesap silinse de bozulmaz.
  yapan_id uuid,
  eylem text not null
    constraint islem_kaydi_eylem_uzunluk check (char_length(eylem) between 1 and 60),
  hedef_tablo text
    constraint islem_kaydi_hedef_tablo_uzunluk check (char_length(hedef_tablo) <= 60),
  hedef_id uuid,
  ayrinti jsonb not null default '{}'::jsonb,
  olusturulma timestamptz not null default now()
);

create index islem_kaydi_olusturulma_idx on public.islem_kaydi (olusturulma desc);
create index islem_kaydi_hedef_idx on public.islem_kaydi (hedef_tablo, hedef_id);
create index islem_kaydi_yapan_idx on public.islem_kaydi (yapan_id);

create trigger islem_kaydi_degistirilemez before update or delete on public.islem_kaydi
  for each row execute function public.degistirilemez();

-- ---------------------------------------------------------------------------
-- Yetki yardımcıları
--
-- security definer gerekçesi: kural içinden kullanici_rolleri ve firmalar
-- okunurken o tabloların kendi RLS kuralları yeniden çalışmasın (sonsuz
-- döngü ve satır başına ek maliyet). İşlevler yalnızca oturumdaki
-- kullanıcıyı (auth.uid()) sorgular; dışarıdan kullanıcı kimliği almaz, bu
-- yüzden başkası adına bilgi sızdıramaz. search_path boştur, nesneler tam
-- adla yazılır. Çalıştırma yetkisi yalnızca authenticated rolündedir.
-- ---------------------------------------------------------------------------
create function public.rol_var_mi(p_rol public.rol)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.kullanici_rolleri
    where kullanici_id = (select auth.uid())
      and rol = p_rol
  );
$$;

create function public.yonetici_mi()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.kullanici_rolleri
    where kullanici_id = (select auth.uid())
      and rol = 'yonetici'
  );
$$;

create function public.dogrulanmis_mi()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.firmalar
    where sahip_id = (select auth.uid())
      and dogrulandi
  );
$$;

revoke execute on function public.rol_var_mi(public.rol) from public, anon;
revoke execute on function public.yonetici_mi() from public, anon;
revoke execute on function public.dogrulanmis_mi() from public, anon;
grant execute on function public.rol_var_mi(public.rol) to authenticated, service_role;
grant execute on function public.yonetici_mi() to authenticated, service_role;
grant execute on function public.dogrulanmis_mi() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Tetikleyiciler
-- ---------------------------------------------------------------------------

-- Yeni hesapta profil ve (kayıtta seçildiyse) ilk rol açılır.
-- security definer gerekçesi: auth şemasındaki ekleme sırasında çalışır ve
-- profiller ile kullanici_rolleri tablolarına yazar; bu tablolara çağıranın
-- ekleme yetkisi yoktur. yonetici rolü burada asla verilmez.
create function public.yeni_kullanici_hazirla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rol text := new.raw_user_meta_data ->> 'rol';
begin
  insert into public.profiller (id, ad_soyad)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'ad_soyad', ''), 120));

  if v_rol in ('alici', 'uretici', 'toptanci') then
    insert into public.kullanici_rolleri (kullanici_id, rol)
    values (new.id, v_rol::public.rol);
  end if;

  return new;
end;
$$;

create trigger yeni_kullanici_hazirla after insert on auth.users
  for each row execute function public.yeni_kullanici_hazirla();

-- Rol eklenip kaldırıldığında işlem kaydı düşülür.
-- security definer gerekçesi: islem_kaydi tablosuna kullanıcıların ekleme
-- yetkisi yoktur; kayıt yalnızca tetikleyiciyle yazılır.
create function public.rol_degisimini_kaydet()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, ayrinti)
  values (
    (select auth.uid()),
    case when tg_op = 'INSERT' then 'rol_eklendi' else 'rol_kaldirildi' end,
    'profiller',
    coalesce(new.kullanici_id, old.kullanici_id),
    jsonb_build_object('rol', coalesce(new.rol, old.rol))
  );
  return null;
end;
$$;

create trigger kullanici_rolleri_kaydet after insert or delete on public.kullanici_rolleri
  for each row execute function public.rol_degisimini_kaydet();

-- Başvuru karara bağlanınca inceleyen ve zaman sunucuda yazılır.
create function public.basvuru_karar_bilgisi()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.durum is distinct from old.durum then
    if old.durum <> 'beklemede' then
      raise exception 'Karara bağlanmış başvuru yeniden değerlendirilemez.'
        using errcode = '42501';
    end if;
    new.inceleyen_id := (select auth.uid());
    new.karar_zamani := now();
  end if;
  return new;
end;
$$;

create trigger dogrulama_basvurulari_karar before update on public.dogrulama_basvurulari
  for each row execute function public.basvuru_karar_bilgisi();

-- Onaylanan başvuru firmayı doğrulanmış yapar ve işlem kaydına düşer.
-- security definer gerekçesi: firmalar.dogrulandi sütununa hiçbir kullanıcı
-- rolünün yazma yetkisi yoktur; rozet yalnızca bu yoldan verilir. Tetikleyici
-- yalnızca başvuru güncellemesinden çalışır, başvuruyu güncelleme kuralı ise
-- yalnızca yöneticiye açıktır.
create function public.basvuru_kararini_uygula()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.durum is distinct from old.durum then
    if new.durum = 'onaylandi' then
      update public.firmalar
      set dogrulandi = true, dogrulanma = now()
      where id = new.firma_id;
    end if;

    insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, ayrinti)
    values (
      (select auth.uid()),
      'basvuru_' || new.durum::text,
      'dogrulama_basvurulari',
      new.id,
      jsonb_build_object('firma_id', new.firma_id)
    );
  end if;
  return null;
end;
$$;

create trigger dogrulama_basvurulari_uygula after update on public.dogrulama_basvurulari
  for each row execute function public.basvuru_kararini_uygula();

revoke execute on function public.yeni_kullanici_hazirla() from public, anon, authenticated;
revoke execute on function public.rol_degisimini_kaydet() from public, anon, authenticated;
revoke execute on function public.basvuru_karar_bilgisi() from public, anon, authenticated;
revoke execute on function public.basvuru_kararini_uygula() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS ve yetkiler
-- ---------------------------------------------------------------------------
alter table public.profiller enable row level security;
alter table public.kullanici_rolleri enable row level security;
alter table public.firmalar enable row level security;
alter table public.dogrulama_basvurulari enable row level security;
alter table public.islem_kaydi enable row level security;

revoke all on table
  public.profiller, public.kullanici_rolleri, public.firmalar,
  public.dogrulama_basvurulari, public.islem_kaydi
from anon, authenticated;

grant select, insert, update, delete on table
  public.profiller, public.kullanici_rolleri, public.firmalar, public.dogrulama_basvurulari
to service_role;
grant select, insert on table public.islem_kaydi to service_role;

-- profiller: kişi yalnızca kendini görür ve düzenler; yönetici hepsini görür.
grant select on table public.profiller to authenticated;
grant update (ad_soyad, telefon) on table public.profiller to authenticated;

create policy "profiller: kendisi ya da yönetici okur" on public.profiller
  for select to authenticated
  using (id = (select auth.uid()) or (select public.yonetici_mi()));

create policy "profiller: kendisi düzenler" on public.profiller
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- kullanici_rolleri: kişi kendine alıcı/üretici/toptancı rolü ekleyip
-- kaldırabilir; yönetici rolünü yalnızca yönetici verir. Güncelleme yoktur.
grant select, delete on table public.kullanici_rolleri to authenticated;
grant insert (kullanici_id, rol) on table public.kullanici_rolleri to authenticated;

create policy "kullanici_rolleri: kendisi ya da yönetici okur" on public.kullanici_rolleri
  for select to authenticated
  using (kullanici_id = (select auth.uid()) or (select public.yonetici_mi()));

create policy "kullanici_rolleri: yönetici dışı rolü kendisi ekler" on public.kullanici_rolleri
  for insert to authenticated
  with check (
    (kullanici_id = (select auth.uid()) and rol <> 'yonetici')
    or (select public.yonetici_mi())
  );

create policy "kullanici_rolleri: yönetici dışı rolü kendisi kaldırır" on public.kullanici_rolleri
  for delete to authenticated
  using (
    (kullanici_id = (select auth.uid()) and rol <> 'yonetici')
    or (select public.yonetici_mi())
  );

-- firmalar: firma kartı herkese açıktır. Doğrulanma ve puan sütunlarına
-- kullanıcı yazamaz (sütun yetkisi verilmez).
grant select on table public.firmalar to anon, authenticated;
grant insert (sahip_id, ad, sehir, ilce, aciklama, yetenekler, kapora_orani)
  on table public.firmalar to authenticated;
grant update (ad, sehir, ilce, aciklama, yetenekler, kapora_orani)
  on table public.firmalar to authenticated;

create policy "firmalar: herkes okur" on public.firmalar
  for select to anon, authenticated
  using (true);

create policy "firmalar: kendi firmasını açar" on public.firmalar
  for insert to authenticated
  with check (sahip_id = (select auth.uid()));

create policy "firmalar: sahibi düzenler" on public.firmalar
  for update to authenticated
  using (sahip_id = (select auth.uid()))
  with check (sahip_id = (select auth.uid()));

-- dogrulama_basvurulari: üretici ve toptancı kendi firması için başvurur;
-- yalnızca yönetici karara bağlar.
grant select on table public.dogrulama_basvurulari to authenticated;
grant insert (firma_id, basvuran_id, vergi_no, vergi_dairesi, levha_yolu)
  on table public.dogrulama_basvurulari to authenticated;
grant update (durum, ret_gerekcesi) on table public.dogrulama_basvurulari to authenticated;

create policy "dogrulama_basvurulari: başvuran ya da yönetici okur" on public.dogrulama_basvurulari
  for select to authenticated
  using (basvuran_id = (select auth.uid()) or (select public.yonetici_mi()));

create policy "dogrulama_basvurulari: üretici ve toptancı kendi firması için başvurur" on public.dogrulama_basvurulari
  for insert to authenticated
  with check (
    basvuran_id = (select auth.uid())
    and ((select public.rol_var_mi('uretici')) or (select public.rol_var_mi('toptanci')))
    and exists (
      select 1 from public.firmalar f
      where f.id = firma_id and f.sahip_id = (select auth.uid())
    )
  );

create policy "dogrulama_basvurulari: yönetici karara bağlar" on public.dogrulama_basvurulari
  for update to authenticated
  using ((select public.yonetici_mi()))
  with check ((select public.yonetici_mi()));

-- islem_kaydi: yalnızca yönetici okur; yazma yalnızca tetikleyicilerle.
grant select on table public.islem_kaydi to authenticated;

create policy "islem_kaydi: yönetici okur" on public.islem_kaydi
  for select to authenticated
  using ((select public.yonetici_mi()));
