-- Faz 2 · 5/6: İletişim ve güven tabloları (sohbetler, mesajlar, bildirimler,
-- puanlar, itirazlar). islem_kaydi 2. geçişte açıldı.

-- ---------------------------------------------------------------------------
-- sohbetler ve mesajlar (teklif ya da anlaşma bazlı)
-- ---------------------------------------------------------------------------
create table public.sohbetler (
  id uuid primary key default gen_random_uuid(),
  teklif_id uuid references public.teklifler (id) on delete cascade,
  anlasma_id uuid references public.anlasmalar (id) on delete cascade,
  alici_id uuid not null references public.profiller (id) on delete cascade,
  saglayici_id uuid not null references public.profiller (id) on delete cascade,
  olusturulma timestamptz not null default now(),
  constraint sohbetler_baglam_var check (teklif_id is not null or anlasma_id is not null),
  constraint sohbetler_taraflar_farkli check (alici_id <> saglayici_id)
);

create unique index sohbetler_teklif_tekil on public.sohbetler (teklif_id) where teklif_id is not null;
create unique index sohbetler_anlasma_tekil on public.sohbetler (anlasma_id) where anlasma_id is not null;
create index sohbetler_alici_idx on public.sohbetler (alici_id);
create index sohbetler_saglayici_idx on public.sohbetler (saglayici_id);

create table public.mesajlar (
  id uuid primary key default gen_random_uuid(),
  sohbet_id uuid not null references public.sohbetler (id) on delete cascade,
  gonderen_id uuid not null references public.profiller (id) on delete cascade,
  icerik text not null
    constraint mesajlar_icerik_uzunluk check (char_length(icerik) between 1 and 2000),
  okundu boolean not null default false,
  olusturulma timestamptz not null default now()
);

create index mesajlar_sohbet_idx on public.mesajlar (sohbet_id, olusturulma desc, id);
create index mesajlar_gonderen_idx on public.mesajlar (gonderen_id);

-- ---------------------------------------------------------------------------
-- bildirimler
-- ---------------------------------------------------------------------------
create table public.bildirimler (
  id uuid primary key default gen_random_uuid(),
  kullanici_id uuid not null references public.profiller (id) on delete cascade,
  tur text not null
    constraint bildirimler_tur_uzunluk check (char_length(tur) between 1 and 40),
  baslik text not null
    constraint bildirimler_baslik_uzunluk check (char_length(baslik) between 1 and 160),
  govde text
    constraint bildirimler_govde_uzunluk check (char_length(govde) <= 500),
  baglanti text
    constraint bildirimler_baglanti_site_ici check (baglanti ~ '^/([^/].*)?$'),
  okundu boolean not null default false,
  olusturulma timestamptz not null default now()
);

create index bildirimler_kullanici_idx on public.bildirimler (kullanici_id, olusturulma desc, id);
create index bildirimler_okunmamis_idx on public.bildirimler (kullanici_id) where not okundu;

-- ---------------------------------------------------------------------------
-- puanlar
-- ---------------------------------------------------------------------------
create table public.puanlar (
  id uuid primary key default gen_random_uuid(),
  anlasma_id uuid not null references public.anlasmalar (id) on delete cascade,
  puanlayan_id uuid not null references public.profiller (id) on delete cascade,
  puanlanan_id uuid not null references public.profiller (id) on delete cascade,
  puan smallint not null
    constraint puanlar_puan_aralik check (puan between 1 and 5),
  yorum text
    constraint puanlar_yorum_uzunluk check (char_length(yorum) <= 1000),
  olusturulma timestamptz not null default now(),
  constraint puanlar_anlasma_puanlayan_tekil unique (anlasma_id, puanlayan_id),
  constraint puanlar_kendine_degil check (puanlayan_id <> puanlanan_id)
);

create index puanlar_puanlanan_idx on public.puanlar (puanlanan_id, olusturulma desc);
create index puanlar_puanlayan_idx on public.puanlar (puanlayan_id);

-- Firma puan ortalaması saklanır, her istekte hesaplanmaz.
-- security definer gerekçesi: firmalar.puan_* sütunlarına hiçbir kullanıcı
-- rolünün yazma yetkisi yoktur; yalnızca puan eklenince bu tetikleyici yazar.
create function public.firma_puanini_guncelle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.firmalar f
  set puan_sayisi = s.adet,
      puan_ortalamasi = s.ortalama
  from (
    select count(*)::integer as adet, coalesce(round(avg(puan), 2), 0) as ortalama
    from public.puanlar
    where puanlanan_id = new.puanlanan_id
  ) s
  where f.sahip_id = new.puanlanan_id;
  return null;
end;
$$;

revoke execute on function public.firma_puanini_guncelle() from public, anon, authenticated;

create trigger puanlar_firma_guncelle after insert on public.puanlar
  for each row execute function public.firma_puanini_guncelle();

-- ---------------------------------------------------------------------------
-- itirazlar
-- ---------------------------------------------------------------------------
create table public.itirazlar (
  id uuid primary key default gen_random_uuid(),
  anlasma_id uuid not null references public.anlasmalar (id) on delete cascade,
  acan_id uuid not null references public.profiller (id) on delete cascade,
  gerekce text not null
    constraint itirazlar_gerekce_uzunluk check (char_length(gerekce) between 10 and 2000),
  yanit text
    constraint itirazlar_yanit_uzunluk check (char_length(yanit) <= 2000),
  durum public.itiraz_durumu not null default 'acik',
  karar text
    constraint itirazlar_karar_uzunluk check (char_length(karar) <= 2000),
  karar_veren_id uuid references public.profiller (id) on delete set null,
  karar_zamani timestamptz,
  olusturulma timestamptz not null default now(),
  guncellenme timestamptz not null default now(),
  constraint itirazlar_karar_gerekceli
    check (durum <> 'karara_baglandi' or karar is not null)
);

create index itirazlar_anlasma_idx on public.itirazlar (anlasma_id);
create index itirazlar_acan_idx on public.itirazlar (acan_id);
create index itirazlar_durum_idx on public.itirazlar (durum, olusturulma);
create index itirazlar_karar_veren_idx on public.itirazlar (karar_veren_id);

create trigger itirazlar_guncellenme before update on public.itirazlar
  for each row execute function public.guncellenme_ayarla();

-- Karşı taraf yalnızca yanıt yazar; karar yalnızca yöneticidedir.
-- Durum alanını kullanıcı değil bu tetikleyici ilerletir.
create function public.itiraz_guncellemesini_denetle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.acan_id <> old.acan_id or new.anlasma_id <> old.anlasma_id
     or new.gerekce <> old.gerekce then
    raise exception 'İtirazın gerekçesi ve tarafları değiştirilemez.' using errcode = '42501';
  end if;

  if (select public.yonetici_mi()) then
    if new.karar is distinct from old.karar then
      new.durum := 'karara_baglandi';
      new.karar_veren_id := (select auth.uid());
      new.karar_zamani := now();
    end if;
    return new;
  end if;

  if new.karar is distinct from old.karar
     or new.karar_veren_id is distinct from old.karar_veren_id
     or new.durum is distinct from old.durum then
    raise exception 'Karar yalnızca yönetici tarafından verilir.' using errcode = '42501';
  end if;

  if new.yanit is distinct from old.yanit and old.durum = 'acik' then
    new.durum := 'yanitlandi';
  end if;
  return new;
end;
$$;

revoke execute on function public.itiraz_guncellemesini_denetle() from public, anon, authenticated;

create trigger itirazlar_denetle before update on public.itirazlar
  for each row execute function public.itiraz_guncellemesini_denetle();

-- ---------------------------------------------------------------------------
-- RLS ve yetkiler
-- ---------------------------------------------------------------------------
alter table public.sohbetler enable row level security;
alter table public.mesajlar enable row level security;
alter table public.bildirimler enable row level security;
alter table public.puanlar enable row level security;
alter table public.itirazlar enable row level security;

revoke all on table
  public.sohbetler, public.mesajlar, public.bildirimler, public.puanlar, public.itirazlar
from anon, authenticated;

grant select, insert, update, delete on table
  public.sohbetler, public.mesajlar, public.bildirimler, public.puanlar, public.itirazlar
to service_role;

-- sohbetler: taraflar okur; sohbeti sunucu açar.
grant select on table public.sohbetler to authenticated;

create policy "sohbetler: taraflar ve yönetici okur" on public.sohbetler
  for select to authenticated
  using (
    alici_id = (select auth.uid())
    or saglayici_id = (select auth.uid())
    or (select public.yonetici_mi())
  );

-- mesajlar: sohbetin tarafı okur ve kendi adına yazar. Düzenleme ve silme yok.
grant select on table public.mesajlar to authenticated;
grant insert (sohbet_id, gonderen_id, icerik) on table public.mesajlar to authenticated;
grant update (okundu) on table public.mesajlar to authenticated;

create policy "mesajlar: sohbet tarafları ve yönetici okur" on public.mesajlar
  for select to authenticated
  using (
    exists (
      select 1 from public.sohbetler s
      where s.id = sohbet_id
        and (s.alici_id = (select auth.uid())
             or s.saglayici_id = (select auth.uid())
             or (select public.yonetici_mi()))
    )
  );

create policy "mesajlar: sohbet tarafı kendi adına yazar" on public.mesajlar
  for insert to authenticated
  with check (
    gonderen_id = (select auth.uid())
    and exists (
      select 1 from public.sohbetler s
      where s.id = sohbet_id
        and (s.alici_id = (select auth.uid()) or s.saglayici_id = (select auth.uid()))
    )
  );

-- Okundu işaretini yalnızca mesajı alan taraf (gönderen olmayan) koyar.
create policy "mesajlar: alan taraf okundu işaretler" on public.mesajlar
  for update to authenticated
  using (
    gonderen_id <> (select auth.uid())
    and exists (
      select 1 from public.sohbetler s
      where s.id = sohbet_id
        and (s.alici_id = (select auth.uid()) or s.saglayici_id = (select auth.uid()))
    )
  )
  with check (gonderen_id <> (select auth.uid()));

-- bildirimler: yalnızca sahibi okur ve okundu işaretler; kaydı sunucu açar.
grant select on table public.bildirimler to authenticated;
grant update (okundu) on table public.bildirimler to authenticated;
grant delete on table public.bildirimler to authenticated;

create policy "bildirimler: sahibi okur" on public.bildirimler
  for select to authenticated using (kullanici_id = (select auth.uid()));
create policy "bildirimler: sahibi okundu işaretler" on public.bildirimler
  for update to authenticated
  using (kullanici_id = (select auth.uid()))
  with check (kullanici_id = (select auth.uid()));
create policy "bildirimler: sahibi siler" on public.bildirimler
  for delete to authenticated using (kullanici_id = (select auth.uid()));

-- puanlar: herkese açık (firma profilinde görünür). Tamamlanan anlaşmanın
-- taraflarından biri, karşı tarafa bir kez puan verir.
grant select on table public.puanlar to anon, authenticated;
grant insert (anlasma_id, puanlayan_id, puanlanan_id, puan, yorum)
  on table public.puanlar to authenticated;

create policy "puanlar: herkes okur" on public.puanlar
  for select to anon, authenticated using (true);

create policy "puanlar: tamamlanan anlaşmanın tarafı verir" on public.puanlar
  for insert to authenticated
  with check (
    puanlayan_id = (select auth.uid())
    and exists (
      select 1 from public.anlasmalar a
      where a.id = anlasma_id
        and a.durum = 'tamamlandi'
        and (
          (a.alici_id = (select auth.uid()) and a.saglayici_id = puanlanan_id)
          or (a.saglayici_id = (select auth.uid()) and a.alici_id = puanlanan_id)
        )
    )
  );

-- itirazlar: taraflar okur; taraflardan biri açar; karşı taraf yanıtlar;
-- yönetici karar verir (tetikleyici sınırları uygular).
grant select on table public.itirazlar to authenticated;
grant insert (anlasma_id, acan_id, gerekce) on table public.itirazlar to authenticated;
grant update (yanit, karar) on table public.itirazlar to authenticated;

create policy "itirazlar: taraflar ve yönetici okur" on public.itirazlar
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

create policy "itirazlar: anlaşmanın tarafı açar" on public.itirazlar
  for insert to authenticated
  with check (
    acan_id = (select auth.uid())
    and exists (
      select 1 from public.anlasmalar a
      where a.id = anlasma_id
        and (a.alici_id = (select auth.uid()) or a.saglayici_id = (select auth.uid()))
    )
  );

create policy "itirazlar: karşı taraf yanıtlar" on public.itirazlar
  for update to authenticated
  using (
    acan_id <> (select auth.uid())
    and exists (
      select 1 from public.anlasmalar a
      where a.id = anlasma_id
        and (a.alici_id = (select auth.uid()) or a.saglayici_id = (select auth.uid()))
    )
  );

create policy "itirazlar: yönetici karar verir" on public.itirazlar
  for update to authenticated
  using ((select public.yonetici_mi()))
  with check ((select public.yonetici_mi()));
