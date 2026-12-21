-- Faz 2 · 4/6: İş tabloları (teklifler, anlaşmalar, olaylar, kapora kayıtları).
--
-- Durum geçişleri (teklifin kabulü, anlaşma adımları, kapora onayı) Faz 6-7'de
-- sunucudaki işlevle yapılır. Bu fazda kullanıcıya bu yazmalar için
-- doğrudan yetki verilmez; service_role kullanılır.

-- ---------------------------------------------------------------------------
-- teklifler
-- ---------------------------------------------------------------------------
create table public.teklifler (
  id uuid primary key default gen_random_uuid(),
  gonderi_id uuid not null references public.gonderiler (id) on delete cascade,
  veren_id uuid not null references public.profiller (id) on delete cascade,
  birim_fiyat_kurus bigint not null
    constraint teklifler_fiyat_negatif_degil check (birim_fiyat_kurus >= 0),
  en_az_adet integer not null
    constraint teklifler_en_az_adet_pozitif check (en_az_adet > 0),
  sure_gun integer not null
    constraint teklifler_sure_pozitif check (sure_gun > 0),
  numune boolean not null default false,
  kalip_maliyeti_kurus bigint not null default 0
    constraint teklifler_kalip_negatif_degil check (kalip_maliyeti_kurus >= 0),
  not_metni text
    constraint teklifler_not_uzunluk check (char_length(not_metni) <= 2000),
  durum public.teklif_durumu not null default 'beklemede',
  olusturulma timestamptz not null default now(),
  guncellenme timestamptz not null default now()
);

-- Bir firma aynı ilana aynı anda tek bekleyen teklif verir.
create unique index teklifler_bekleyen_tekil
  on public.teklifler (gonderi_id, veren_id) where durum = 'beklemede';
create index teklifler_gonderi_idx on public.teklifler (gonderi_id, durum);
create index teklifler_veren_idx on public.teklifler (veren_id, olusturulma desc);

create trigger teklifler_guncellenme before update on public.teklifler
  for each row execute function public.guncellenme_ayarla();

-- ---------------------------------------------------------------------------
-- anlasmalar
-- ---------------------------------------------------------------------------
create table public.anlasmalar (
  id uuid primary key default gen_random_uuid(),
  teklif_id uuid not null references public.teklifler (id) on delete restrict,
  gonderi_id uuid not null references public.gonderiler (id) on delete restrict,
  alici_id uuid not null references public.profiller (id) on delete restrict,
  saglayici_id uuid not null references public.profiller (id) on delete restrict,
  adet integer not null
    constraint anlasmalar_adet_pozitif check (adet > 0),
  birim_fiyat_kurus bigint not null
    constraint anlasmalar_fiyat_negatif_degil check (birim_fiyat_kurus >= 0),
  kalip_maliyeti_kurus bigint not null default 0
    constraint anlasmalar_kalip_negatif_degil check (kalip_maliyeti_kurus >= 0),
  numune boolean not null default false,
  -- Teklif kabul edildiği anda sabitlenir; sonradan firma ayarı değişse de değişmez.
  kapora_orani smallint not null
    constraint anlasmalar_kapora_orani_gecerli check (kapora_orani in (10, 30, 50)),
  durum public.anlasma_durumu not null default 'anlasildi',
  olusturulma timestamptz not null default now(),
  guncellenme timestamptz not null default now(),
  constraint anlasmalar_teklif_tekil unique (teklif_id),
  constraint anlasmalar_taraflar_farkli check (alici_id <> saglayici_id)
);

create index anlasmalar_alici_idx on public.anlasmalar (alici_id, olusturulma desc);
create index anlasmalar_saglayici_idx on public.anlasmalar (saglayici_id, olusturulma desc);
create index anlasmalar_gonderi_idx on public.anlasmalar (gonderi_id);
create index anlasmalar_durum_idx on public.anlasmalar (durum);

create trigger anlasmalar_guncellenme before update on public.anlasmalar
  for each row execute function public.guncellenme_ayarla();

-- ---------------------------------------------------------------------------
-- anlasma_olaylari (değişmez)
-- ---------------------------------------------------------------------------
create table public.anlasma_olaylari (
  id uuid primary key default gen_random_uuid(),
  anlasma_id uuid not null references public.anlasmalar (id) on delete restrict,
  onceki_durum public.anlasma_durumu,
  yeni_durum public.anlasma_durumu not null,
  yapan_id uuid,
  aciklama text
    constraint anlasma_olaylari_aciklama_uzunluk check (char_length(aciklama) <= 1000),
  olusturulma timestamptz not null default now()
);

create index anlasma_olaylari_anlasma_idx on public.anlasma_olaylari (anlasma_id, olusturulma);

create trigger anlasma_olaylari_degistirilemez before update or delete on public.anlasma_olaylari
  for each row execute function public.degistirilemez();

-- ---------------------------------------------------------------------------
-- kapora_kayitlari (platform para tutmaz; yalnızca kayıt ve dekont)
-- ---------------------------------------------------------------------------
create table public.kapora_kayitlari (
  id uuid primary key default gen_random_uuid(),
  anlasma_id uuid not null references public.anlasmalar (id) on delete cascade,
  gonderen_id uuid not null references public.profiller (id) on delete restrict,
  tutar_kurus bigint not null
    constraint kapora_kayitlari_tutar_pozitif check (tutar_kurus > 0),
  gonderim_tarihi date not null default current_date,
  dekont_yolu text
    constraint kapora_kayitlari_dekont_yolu_uzunluk check (char_length(dekont_yolu) <= 300),
  onaylandi boolean not null default false,
  onaylayan_id uuid references public.profiller (id) on delete set null,
  onay_zamani timestamptz,
  olusturulma timestamptz not null default now()
);

create index kapora_kayitlari_anlasma_idx on public.kapora_kayitlari (anlasma_id);
create index kapora_kayitlari_gonderen_idx on public.kapora_kayitlari (gonderen_id);
create index kapora_kayitlari_onaylayan_idx on public.kapora_kayitlari (onaylayan_id);

-- ---------------------------------------------------------------------------
-- RLS ve yetkiler
-- ---------------------------------------------------------------------------
alter table public.teklifler enable row level security;
alter table public.anlasmalar enable row level security;
alter table public.anlasma_olaylari enable row level security;
alter table public.kapora_kayitlari enable row level security;

revoke all on table
  public.teklifler, public.anlasmalar, public.anlasma_olaylari, public.kapora_kayitlari
from anon, authenticated;

grant select, insert, update, delete on table
  public.teklifler, public.anlasmalar, public.kapora_kayitlari
to service_role;
grant select, insert on table public.anlasma_olaylari to service_role;

-- teklifler: teklif veren, ilan sahibi ve yönetici görür.
-- Veren yalnızca kendi bekleyen teklifini düzenler ya da geri çeker.
-- Kabul/ret kararı sunucu işleviyle (service_role) verilir.
grant select on table public.teklifler to authenticated;
grant insert (gonderi_id, veren_id, birim_fiyat_kurus, en_az_adet, sure_gun,
              numune, kalip_maliyeti_kurus, not_metni)
  on table public.teklifler to authenticated;
grant update (birim_fiyat_kurus, en_az_adet, sure_gun, numune,
              kalip_maliyeti_kurus, not_metni, durum)
  on table public.teklifler to authenticated;

create policy "teklifler: veren, ilan sahibi ya da yönetici okur" on public.teklifler
  for select to authenticated
  using (
    veren_id = (select auth.uid())
    or (select public.yonetici_mi())
    or exists (
      select 1 from public.gonderiler g
      where g.id = gonderi_id and g.sahip_id = (select auth.uid())
    )
  );

create policy "teklifler: üretici ve toptancı görebildiği ilana teklif verir" on public.teklifler
  for insert to authenticated
  with check (
    veren_id = (select auth.uid())
    and ((select public.rol_var_mi('uretici')) or (select public.rol_var_mi('toptanci')))
    and exists (
      select 1 from public.gonderiler g
      where g.id = gonderi_id
        and g.durum = 'yayinda'
        and g.sahip_id <> (select auth.uid())
        and g.tur in ('uretim_talebi', 'toptan_alim')
    )
  );

create policy "teklifler: veren bekleyen teklifini düzenler" on public.teklifler
  for update to authenticated
  using (veren_id = (select auth.uid()) and durum = 'beklemede')
  with check (
    veren_id = (select auth.uid())
    and durum in ('beklemede', 'geri_cekildi')
  );

-- anlasmalar ve anlasma_olaylari: yalnızca taraflar ve yönetici okur; yazma sunucudadır.
grant select on table public.anlasmalar to authenticated;
grant select on table public.anlasma_olaylari to authenticated;

create policy "anlasmalar: taraflar ve yönetici okur" on public.anlasmalar
  for select to authenticated
  using (
    alici_id = (select auth.uid())
    or saglayici_id = (select auth.uid())
    or (select public.yonetici_mi())
  );

create policy "anlasma_olaylari: taraflar ve yönetici okur" on public.anlasma_olaylari
  for select to authenticated
  using (
    exists (
      select 1 from public.anlasmalar a
      where a.id = anlasma_id
        and (a.alici_id = (select auth.uid())
             or a.saglayici_id = (select auth.uid())
             or (select public.yonetici_mi()))
    )
  );

-- kapora_kayitlari: alıcı kendi anlaşmasına kayıt girer; taraflar okur.
-- Onay (onaylandi, onaylayan_id) sunucu işleviyle verilir.
grant select on table public.kapora_kayitlari to authenticated;
grant insert (anlasma_id, gonderen_id, tutar_kurus, gonderim_tarihi, dekont_yolu)
  on table public.kapora_kayitlari to authenticated;

create policy "kapora_kayitlari: taraflar ve yönetici okur" on public.kapora_kayitlari
  for select to authenticated
  using (
    exists (
      select 1 from public.anlasmalar a
      where a.id = anlasma_id
        and (a.alici_id = (select auth.uid())
             or a.saglayici_id = (select auth.uid())
             or (select public.yonetici_mi()))
    )
  );

create policy "kapora_kayitlari: alıcı kendi anlaşmasına girer" on public.kapora_kayitlari
  for insert to authenticated
  with check (
    gonderen_id = (select auth.uid())
    and exists (
      select 1 from public.anlasmalar a
      where a.id = anlasma_id and a.alici_id = (select auth.uid())
    )
  );
