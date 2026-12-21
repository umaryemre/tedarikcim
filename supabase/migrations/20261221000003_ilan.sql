-- Faz 2 · 3/6: İlan tabloları (kategoriler, gönderiler, parçalar, stok, fiyat kademeleri).
-- Para kuruş cinsinden tam sayıdır (_kurus).

-- ---------------------------------------------------------------------------
-- kategoriler
-- ---------------------------------------------------------------------------
create table public.kategoriler (
  id uuid primary key default gen_random_uuid(),
  ad text not null
    constraint kategoriler_ad_uzunluk check (char_length(ad) between 2 and 80),
  slug text not null
    constraint kategoriler_slug_bicim check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sira smallint not null default 0,
  olusturulma timestamptz not null default now(),
  constraint kategoriler_slug_tekil unique (slug)
);

-- ---------------------------------------------------------------------------
-- gonderiler
-- ---------------------------------------------------------------------------
create table public.gonderiler (
  id uuid primary key default gen_random_uuid(),
  sahip_id uuid not null references public.profiller (id) on delete cascade,
  tur public.gonderi_turu not null,
  baslik text not null
    constraint gonderiler_baslik_uzunluk check (char_length(baslik) between 5 and 160),
  aciklama text not null default ''
    constraint gonderiler_aciklama_uzunluk check (char_length(aciklama) <= 5000),
  kategori_id uuid references public.kategoriler (id) on delete set null,
  adet integer not null
    constraint gonderiler_adet_pozitif check (adet > 0),
  butce_kurus bigint
    constraint gonderiler_butce_negatif_degil check (butce_kurus >= 0),
  sehir text not null
    constraint gonderiler_sehir_uzunluk check (char_length(sehir) between 2 and 40),
  gorunurluk public.gorunurluk not null default 'herkes',
  durum public.gonderi_durumu not null default 'yayinda',
  son_tarih date,
  olusturulma timestamptz not null default now(),
  guncellenme timestamptz not null default now()
);

-- Akış: durum + tür + yeni olan üstte (imleç tabanlı sayfalama için).
create index gonderiler_akis_idx on public.gonderiler (durum, tur, olusturulma desc, id);
create index gonderiler_sahip_idx on public.gonderiler (sahip_id, olusturulma desc);
create index gonderiler_kategori_idx on public.gonderiler (kategori_id);
create index gonderiler_sehir_idx on public.gonderiler (sehir);

create trigger gonderiler_guncellenme before update on public.gonderiler
  for each row execute function public.guncellenme_ayarla();

-- ---------------------------------------------------------------------------
-- gonderi_parcalari
-- ---------------------------------------------------------------------------
create table public.gonderi_parcalari (
  id uuid primary key default gen_random_uuid(),
  gonderi_id uuid not null references public.gonderiler (id) on delete cascade,
  ad text not null
    constraint gonderi_parcalari_ad_uzunluk check (char_length(ad) between 2 and 120),
  aciklama text
    constraint gonderi_parcalari_aciklama_uzunluk check (char_length(aciklama) <= 1000),
  adet integer not null
    constraint gonderi_parcalari_adet_pozitif check (adet > 0),
  sira smallint not null default 0,
  olusturulma timestamptz not null default now()
);

create index gonderi_parcalari_gonderi_idx on public.gonderi_parcalari (gonderi_id, sira);

-- ---------------------------------------------------------------------------
-- stok_urunleri ve fiyat_kademeleri (toptancı kataloğu)
-- ---------------------------------------------------------------------------
create table public.stok_urunleri (
  id uuid primary key default gen_random_uuid(),
  sahip_id uuid not null references public.profiller (id) on delete cascade,
  kategori_id uuid references public.kategoriler (id) on delete set null,
  ad text not null
    constraint stok_urunleri_ad_uzunluk check (char_length(ad) between 3 and 160),
  aciklama text not null default ''
    constraint stok_urunleri_aciklama_uzunluk check (char_length(aciklama) <= 3000),
  birim text not null default 'adet'
    constraint stok_urunleri_birim_uzunluk check (char_length(birim) between 1 and 20),
  stok_adedi integer not null default 0
    constraint stok_urunleri_stok_negatif_degil check (stok_adedi >= 0),
  gorsel_yolu text
    constraint stok_urunleri_gorsel_yolu_uzunluk check (char_length(gorsel_yolu) <= 300),
  aktif boolean not null default true,
  olusturulma timestamptz not null default now(),
  guncellenme timestamptz not null default now()
);

create index stok_urunleri_sahip_idx on public.stok_urunleri (sahip_id);
create index stok_urunleri_liste_idx on public.stok_urunleri (aktif, olusturulma desc, id);
create index stok_urunleri_kategori_idx on public.stok_urunleri (kategori_id);

create trigger stok_urunleri_guncellenme before update on public.stok_urunleri
  for each row execute function public.guncellenme_ayarla();

create table public.fiyat_kademeleri (
  id uuid primary key default gen_random_uuid(),
  stok_urunu_id uuid not null references public.stok_urunleri (id) on delete cascade,
  en_az_adet integer not null
    constraint fiyat_kademeleri_adet_pozitif check (en_az_adet > 0),
  birim_fiyat_kurus bigint not null
    constraint fiyat_kademeleri_fiyat_negatif_degil check (birim_fiyat_kurus >= 0),
  olusturulma timestamptz not null default now(),
  constraint fiyat_kademeleri_adet_tekil unique (stok_urunu_id, en_az_adet)
);

-- ---------------------------------------------------------------------------
-- RLS ve yetkiler
-- ---------------------------------------------------------------------------
alter table public.kategoriler enable row level security;
alter table public.gonderiler enable row level security;
alter table public.gonderi_parcalari enable row level security;
alter table public.stok_urunleri enable row level security;
alter table public.fiyat_kademeleri enable row level security;

revoke all on table
  public.kategoriler, public.gonderiler, public.gonderi_parcalari,
  public.stok_urunleri, public.fiyat_kademeleri
from anon, authenticated;

grant select, insert, update, delete on table
  public.kategoriler, public.gonderiler, public.gonderi_parcalari,
  public.stok_urunleri, public.fiyat_kademeleri
to service_role;

-- kategoriler: herkes okur, yalnızca yönetici yazar.
grant select on table public.kategoriler to anon, authenticated;
grant insert, update, delete on table public.kategoriler to authenticated;

create policy "kategoriler: herkes okur" on public.kategoriler
  for select to anon, authenticated using (true);
create policy "kategoriler: yönetici ekler" on public.kategoriler
  for insert to authenticated with check ((select public.yonetici_mi()));
create policy "kategoriler: yönetici düzenler" on public.kategoriler
  for update to authenticated
  using ((select public.yonetici_mi())) with check ((select public.yonetici_mi()));
create policy "kategoriler: yönetici siler" on public.kategoriler
  for delete to authenticated using ((select public.yonetici_mi()));

-- gonderiler
--   Okuma: yayındaki ilan. Görünürlüğü "dogrulanmis" olan ilanı yalnızca
--   doğrulanmış firma, sahibi ve yönetici görür. Sahibi her durumda kendi
--   ilanını görür.
--   Yazma: talep (uretim_talebi, toptan_alim) alıcı; stok ilanı toptancı açar.
grant select on table public.gonderiler to anon, authenticated;
grant insert (sahip_id, tur, baslik, aciklama, kategori_id, adet, butce_kurus,
              sehir, gorunurluk, son_tarih)
  on table public.gonderiler to authenticated;
grant update (baslik, aciklama, kategori_id, adet, butce_kurus, sehir,
              gorunurluk, son_tarih, durum)
  on table public.gonderiler to authenticated;
grant delete on table public.gonderiler to authenticated;

create policy "gonderiler: herkese açık yayındakini okur" on public.gonderiler
  for select to anon
  using (durum = 'yayinda' and gorunurluk = 'herkes');

create policy "gonderiler: oturumlu görebildiğini okur" on public.gonderiler
  for select to authenticated
  using (
    sahip_id = (select auth.uid())
    or (select public.yonetici_mi())
    or (
      durum = 'yayinda'
      and (gorunurluk = 'herkes' or (select public.dogrulanmis_mi()))
    )
  );

create policy "gonderiler: rolüne uygun ilan açar" on public.gonderiler
  for insert to authenticated
  with check (
    sahip_id = (select auth.uid())
    and (
      (tur in ('uretim_talebi', 'toptan_alim') and (select public.rol_var_mi('alici')))
      or (tur = 'stok_ilani' and (select public.rol_var_mi('toptanci')))
    )
  );

create policy "gonderiler: sahibi düzenler" on public.gonderiler
  for update to authenticated
  using (sahip_id = (select auth.uid()))
  with check (sahip_id = (select auth.uid()) and durum <> 'kaldirildi');

create policy "gonderiler: yönetici düzenler" on public.gonderiler
  for update to authenticated
  using ((select public.yonetici_mi())) with check ((select public.yonetici_mi()));

create policy "gonderiler: sahibi siler" on public.gonderiler
  for delete to authenticated
  using (sahip_id = (select auth.uid()) or (select public.yonetici_mi()));

-- gonderi_parcalari: ilanın görünürlüğünü izler (alt sorgu gonderiler kuralından geçer).
grant select on table public.gonderi_parcalari to anon, authenticated;
grant insert (gonderi_id, ad, aciklama, adet, sira) on table public.gonderi_parcalari to authenticated;
grant update (ad, aciklama, adet, sira) on table public.gonderi_parcalari to authenticated;
grant delete on table public.gonderi_parcalari to authenticated;

create policy "gonderi_parcalari: ilanı görebilen okur" on public.gonderi_parcalari
  for select to anon, authenticated
  using (exists (select 1 from public.gonderiler g where g.id = gonderi_id));

create policy "gonderi_parcalari: ilan sahibi ekler" on public.gonderi_parcalari
  for insert to authenticated
  with check (exists (
    select 1 from public.gonderiler g
    where g.id = gonderi_id and g.sahip_id = (select auth.uid())
  ));

create policy "gonderi_parcalari: ilan sahibi düzenler" on public.gonderi_parcalari
  for update to authenticated
  using (exists (
    select 1 from public.gonderiler g
    where g.id = gonderi_id and g.sahip_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.gonderiler g
    where g.id = gonderi_id and g.sahip_id = (select auth.uid())
  ));

create policy "gonderi_parcalari: ilan sahibi siler" on public.gonderi_parcalari
  for delete to authenticated
  using (exists (
    select 1 from public.gonderiler g
    where g.id = gonderi_id and g.sahip_id = (select auth.uid())
  ));

-- stok_urunleri: aktif ürünler herkese açık; sahibi hepsini görür ve yönetir.
grant select on table public.stok_urunleri to anon, authenticated;
grant insert (sahip_id, kategori_id, ad, aciklama, birim, stok_adedi, gorsel_yolu, aktif)
  on table public.stok_urunleri to authenticated;
grant update (kategori_id, ad, aciklama, birim, stok_adedi, gorsel_yolu, aktif)
  on table public.stok_urunleri to authenticated;
grant delete on table public.stok_urunleri to authenticated;

create policy "stok_urunleri: aktif olanı herkes okur" on public.stok_urunleri
  for select to anon, authenticated
  using (aktif);

create policy "stok_urunleri: sahibi ya da yönetici hepsini okur" on public.stok_urunleri
  for select to authenticated
  using (sahip_id = (select auth.uid()) or (select public.yonetici_mi()));

create policy "stok_urunleri: toptancı ekler" on public.stok_urunleri
  for insert to authenticated
  with check (sahip_id = (select auth.uid()) and (select public.rol_var_mi('toptanci')));

create policy "stok_urunleri: sahibi düzenler" on public.stok_urunleri
  for update to authenticated
  using (sahip_id = (select auth.uid()))
  with check (sahip_id = (select auth.uid()));

create policy "stok_urunleri: sahibi ya da yönetici siler" on public.stok_urunleri
  for delete to authenticated
  using (sahip_id = (select auth.uid()) or (select public.yonetici_mi()));

-- fiyat_kademeleri: ürünün görünürlüğünü izler.
grant select on table public.fiyat_kademeleri to anon, authenticated;
grant insert (stok_urunu_id, en_az_adet, birim_fiyat_kurus) on table public.fiyat_kademeleri to authenticated;
grant update (en_az_adet, birim_fiyat_kurus) on table public.fiyat_kademeleri to authenticated;
grant delete on table public.fiyat_kademeleri to authenticated;

create policy "fiyat_kademeleri: ürünü görebilen okur" on public.fiyat_kademeleri
  for select to anon, authenticated
  using (exists (select 1 from public.stok_urunleri s where s.id = stok_urunu_id));

create policy "fiyat_kademeleri: ürün sahibi ekler" on public.fiyat_kademeleri
  for insert to authenticated
  with check (exists (
    select 1 from public.stok_urunleri s
    where s.id = stok_urunu_id and s.sahip_id = (select auth.uid())
  ));

create policy "fiyat_kademeleri: ürün sahibi düzenler" on public.fiyat_kademeleri
  for update to authenticated
  using (exists (
    select 1 from public.stok_urunleri s
    where s.id = stok_urunu_id and s.sahip_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.stok_urunleri s
    where s.id = stok_urunu_id and s.sahip_id = (select auth.uid())
  ));

create policy "fiyat_kademeleri: ürün sahibi siler" on public.fiyat_kademeleri
  for delete to authenticated
  using (exists (
    select 1 from public.stok_urunleri s
    where s.id = stok_urunu_id and s.sahip_id = (select auth.uid())
  ));
