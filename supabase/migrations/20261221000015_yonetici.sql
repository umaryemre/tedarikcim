-- Faz 10: Yönetici paneli. Gerekçeli işlem kaydı, ilan şikâyeti ve kaldırma, hesap
-- askısı, panel özeti ve arama işlevleri.
--
-- Yeni tablo: ilan_sikayetleri. Yönetici kararları yalnızca aşağıdaki işlevlerle verilir;
-- her biri aynı işlemde islem_kaydi satırını yazar. Ortak hata kodları: 42501 yetki yok,
-- YN001 kayıt bu arada değişmiş, AN003 gerekçe kısa, AH001 hesap askıda.

-- ---------------------------------------------------------------------------
-- islem_kaydi: gerekçe ve liste dizinleri
-- ---------------------------------------------------------------------------
alter table public.islem_kaydi
  add column gerekce text
    constraint islem_kaydi_gerekce_uzunluk check (char_length(gerekce) <= 2000);

drop index public.islem_kaydi_olusturulma_idx;
drop index public.islem_kaydi_yapan_idx;
create index islem_kaydi_tarih_idx on public.islem_kaydi (olusturulma desc, id desc);
create index islem_kaydi_yapan_idx on public.islem_kaydi (yapan_id, olusturulma desc, id desc);
create index islem_kaydi_eylem_idx on public.islem_kaydi (eylem, olusturulma desc, id desc);

-- Güncelleme ve silme Faz 2'den beri kapalıdır; tablo toptan da boşaltılamaz.
create trigger islem_kaydi_bosaltilamaz before truncate on public.islem_kaydi
  for each statement execute function public.degistirilemez();

-- ---------------------------------------------------------------------------
-- Hesap askısı
--
-- Askıdaki kullanıcı oturum açar ve kayıtlarını okur, ama hiçbir şey yazamaz. Açık
-- oturumun belirteci geçerli kaldığı için engel oturumda değil veritabanındadır:
-- istemcinin yazabildiği her tabloda aşağıdaki tetikleyici çalışır. Tetikleyici
-- security definer işlevlerin (teklif_kabul, anlasma_ilerlet…) yazdıklarını da durdurur,
-- çünkü auth.uid() orada da isteği yapan kullanıcıdır.
-- ---------------------------------------------------------------------------
alter table public.profiller
  add column askiya_alinma timestamptz,
  add column aski_gerekcesi text
    constraint profiller_aski_gerekcesi_uzunluk check (char_length(aski_gerekcesi) <= 1000),
  add constraint profiller_aski_tutarli
    check ((askiya_alinma is null) = (aski_gerekcesi is null));

create index profiller_liste_idx on public.profiller (olusturulma desc, id desc);
create index profiller_askida_idx on public.profiller (olusturulma desc, id desc)
  where askiya_alinma is not null;

-- security definer gerekçesi: rol_var_mi ile aynıdır; yalnızca oturumdaki kullanıcıyı sorgular.
create function public.askida_mi()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiller
    where id = (select auth.uid()) and askiya_alinma is not null
  );
$$;

-- Askıdaki hesap yönetici yetkisini de kullanamaz.
create or replace function public.yonetici_mi()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.kullanici_rolleri r
    join public.profiller p on p.id = r.kullanici_id
    where r.kullanici_id = (select auth.uid())
      and r.rol = 'yonetici'
      and p.askiya_alinma is null
  );
$$;

-- security definer gerekçesi: askida_mi() ile aynıdır.
create function public.askida_engelle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.askida_mi() then
    raise exception 'Hesap askıda.' using errcode = 'AH001';
  end if;
  return null;
end;
$$;

-- Dosya yükleme, değiştirme ve silme de kapanır.
create policy "askıdaki hesap dosya yükleyemez" on storage.objects
  as restrictive for insert to authenticated with check (not (select public.askida_mi()));
create policy "askıdaki hesap dosya değiştiremez" on storage.objects
  as restrictive for update to authenticated using (not (select public.askida_mi()));
create policy "askıdaki hesap dosya silemez" on storage.objects
  as restrictive for delete to authenticated using (not (select public.askida_mi()));

-- Askıdaki hesabın ilanları ve ürünleri başkasına görünmez. Bilgi satırda saklanır;
-- akış her ilan için profile bakmaz. Yalnızca aşağıdaki işlevler yazar.
alter table public.gonderiler
  add column sahip_askida boolean not null default false,
  add column kaldirma_gerekcesi text
    constraint gonderiler_kaldirma_gerekcesi_uzunluk check (char_length(kaldirma_gerekcesi) <= 1000),
  add column kaldirilma timestamptz;
alter table public.stok_urunleri add column sahip_askida boolean not null default false;

-- Askıya alma sürerken açılan ilan görünür kalmasın: profil satırı kilitlenerek okunur.
-- security definer gerekçesi: kullanıcının profil satırını kilitleme yetkisi yoktur.
create function public.sahip_askisini_yaz()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select p.askiya_alinma is not null into new.sahip_askida
  from public.profiller p where p.id = new.sahip_id for share;
  -- Profil yoksa hatayı yabancı anahtar verir.
  new.sahip_askida := coalesce(new.sahip_askida, false);
  return new;
end;
$$;

create trigger gonderiler_sahip_askisi before insert on public.gonderiler
  for each row execute function public.sahip_askisini_yaz();
create trigger stok_urunleri_sahip_askisi before insert on public.stok_urunleri
  for each row execute function public.sahip_askisini_yaz();

-- Askıdaki firmayla yeni anlaşma yapılamaz (TK006); teklifi bekler, askı kalkınca
-- yeniden kabul edilebilir. security definer gerekçesi: alıcı, firmanın profilini okuyamaz.
create function public.anlasma_tarafini_denetle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.profiller p
    where p.id = new.saglayici_id and p.askiya_alinma is not null
  ) then
    raise exception 'Teklif veren firmanın hesabı askıda.' using errcode = 'TK006';
  end if;
  return new;
end;
$$;

create trigger anlasmalar_taraf_askisi before insert on public.anlasmalar
  for each row execute function public.anlasma_tarafini_denetle();

-- Askıdaki kullanıcının ilanına, onu önceki teklifinden gören firma da teklif veremez.
-- security definer gerekçesi: ilan satırı RLS'ten bağımsız okunur.
create function public.teklif_ilan_askisini_denetle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.gonderiler g where g.id = new.gonderi_id and g.sahip_askida
  ) then
    raise exception 'İlan sahibinin hesabı askıda.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger teklifler_ilan_askisi before insert on public.teklifler
  for each row execute function public.teklif_ilan_askisini_denetle();

-- ---------------------------------------------------------------------------
-- Görünürlük kuralları: askı eklenir. Yöneticinin ilanı ve ürünü doğrudan değiştirme ve
-- silme yetkisi kaldırılır; kayda geçmeyen karar verilemez. Kategori ekranı olmadığı
-- için kategoriler de yalnızca sunucudan değişir.
-- ---------------------------------------------------------------------------
drop policy "gonderiler: herkese açık yayındakini okur" on public.gonderiler;
create policy "gonderiler: herkese açık yayındakini okur" on public.gonderiler
  for select to anon
  using (durum = 'yayinda' and gorunurluk = 'herkes' and not sahip_askida);

drop policy "gonderiler: oturumlu görebildiğini okur" on public.gonderiler;
create policy "gonderiler: oturumlu görebildiğini okur" on public.gonderiler
  for select to authenticated
  using (
    sahip_id = (select auth.uid())
    or (select public.yonetici_mi())
    or (
      durum = 'yayinda'
      and not sahip_askida
      and (gorunurluk = 'herkes' or (select public.dogrulanmis_mi()))
    )
    or (durum <> 'kaldirildi' and id in (select public.teklif_verdigim_ilanlar()))
  );

drop policy "gonderiler: yönetici düzenler" on public.gonderiler;
-- Kaldırılan ilan kararın kanıtıdır; sahibi silemez (şikâyetli ilan: sikayetli_ilani_koru).
drop policy "gonderiler: sahibi siler" on public.gonderiler;
create policy "gonderiler: sahibi siler" on public.gonderiler
  for delete to authenticated
  using (sahip_id = (select auth.uid()) and durum <> 'kaldirildi');

-- Kaldırılan ilanın parçaları da değişmez (görsellerde bu koşul Faz 4'ten beri vardır).
drop policy "gonderi_parcalari: ilan sahibi ekler" on public.gonderi_parcalari;
create policy "gonderi_parcalari: ilan sahibi ekler" on public.gonderi_parcalari
  for insert to authenticated
  with check (exists (
    select 1 from public.gonderiler g
    where g.id = gonderi_id and g.sahip_id = (select auth.uid()) and g.durum <> 'kaldirildi'
  ));
drop policy "gonderi_parcalari: ilan sahibi düzenler" on public.gonderi_parcalari;
create policy "gonderi_parcalari: ilan sahibi düzenler" on public.gonderi_parcalari
  for update to authenticated
  using (exists (
    select 1 from public.gonderiler g
    where g.id = gonderi_id and g.sahip_id = (select auth.uid()) and g.durum <> 'kaldirildi'
  ))
  with check (exists (
    select 1 from public.gonderiler g
    where g.id = gonderi_id and g.sahip_id = (select auth.uid()) and g.durum <> 'kaldirildi'
  ));
drop policy "gonderi_parcalari: ilan sahibi siler" on public.gonderi_parcalari;
create policy "gonderi_parcalari: ilan sahibi siler" on public.gonderi_parcalari
  for delete to authenticated
  using (exists (
    select 1 from public.gonderiler g
    where g.id = gonderi_id and g.sahip_id = (select auth.uid()) and g.durum <> 'kaldirildi'
  ));

-- Yönetici başkasının rolünü gerekçesiz değiştiremez; yonetici rolünü yalnızca sunucu
-- verir ve alır. Rol ekranı gerekirse gerekçeli bir işlevle açılır.
drop policy "kullanici_rolleri: yönetici dışı rolü kendisi ekler" on public.kullanici_rolleri;
create policy "kullanici_rolleri: yönetici dışı rolü kendisi ekler" on public.kullanici_rolleri
  for insert to authenticated
  with check (kullanici_id = (select auth.uid()) and rol <> 'yonetici');
drop policy "kullanici_rolleri: yönetici dışı rolü kendisi kaldırır" on public.kullanici_rolleri;
create policy "kullanici_rolleri: yönetici dışı rolü kendisi kaldırır" on public.kullanici_rolleri
  for delete to authenticated
  using (kullanici_id = (select auth.uid()) and rol <> 'yonetici');

drop policy "stok_urunleri: aktif olanı herkes okur" on public.stok_urunleri;
create policy "stok_urunleri: aktif olanı herkes okur" on public.stok_urunleri
  for select to anon, authenticated
  using (aktif and not sahip_askida);
drop policy "stok_urunleri: sahibi ya da yönetici siler" on public.stok_urunleri;
create policy "stok_urunleri: sahibi siler" on public.stok_urunleri
  for delete to authenticated using (sahip_id = (select auth.uid()));

drop policy "kategoriler: yönetici ekler" on public.kategoriler;
drop policy "kategoriler: yönetici düzenler" on public.kategoriler;
drop policy "kategoriler: yönetici siler" on public.kategoriler;
revoke insert, update, delete on table public.kategoriler from authenticated;

-- Arama ve kapsam işlevleri aynı görünürlük kuralını yineler (bkz. Faz 5 ve 6).
create or replace function public.gonderi_ara_kimlikler(p_metin text)
returns setof uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sorgu tsquery := public.arama_sorgusu(p_metin);
  v_yonetici boolean := public.yonetici_mi();
  v_hepsi boolean := public.dogrulanmis_mi() or v_yonetici;
begin
  return query
    select g.id from public.gonderiler g
    where public.arama_vektoru(g.baslik || ' ' || g.aciklama) @@ v_sorgu
      and g.durum = 'yayinda'
      and (
        g.sahip_id = (select auth.uid())
        or g.id in (select public.teklif_verdigim_ilanlar())
        or ((g.gorunurluk = 'herkes' or v_hepsi) and (v_yonetici or not g.sahip_askida))
      );
end;
$$;

create or replace function public.anlasilan_kapsamlar(p_gonderi_id uuid)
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
      or (
        g.durum = 'yayinda' and not g.sahip_askida
        and (g.gorunurluk = 'herkes' or public.dogrulanmis_mi())
      )
    );
$$;

-- ---------------------------------------------------------------------------
-- ilan_sikayetleri
--
-- Oturumlu kullanıcı, gördüğü ve kendisinin olmayan yayındaki ilanı şikâyet eder.
-- Şikâyeti yalnızca eden ve yönetici okur; ilan sahibi kimin şikâyet ettiğini öğrenmez.
-- Karar sütunlarını yalnızca aşağıdaki işlevler yazar.
-- ---------------------------------------------------------------------------
create type public.sikayet_nedeni as enum
  ('yaniltici', 'yasak_urun', 'iletisim_bilgisi', 'mukerrer', 'diger');
create type public.sikayet_durumu as enum ('yeni', 'hakli', 'yersiz');

create table public.ilan_sikayetleri (
  id uuid primary key default gen_random_uuid(),
  gonderi_id uuid not null references public.gonderiler (id) on delete cascade,
  sikayet_eden_id uuid not null references public.profiller (id) on delete cascade,
  neden public.sikayet_nedeni not null,
  aciklama text
    constraint ilan_sikayetleri_aciklama_uzunluk check (char_length(aciklama) <= 1000),
  durum public.sikayet_durumu not null default 'yeni',
  karar_gerekcesi text
    constraint ilan_sikayetleri_karar_gerekcesi_uzunluk check (char_length(karar_gerekcesi) <= 1000),
  karar_veren_id uuid references public.profiller (id) on delete set null,
  karar_zamani timestamptz,
  olusturulma timestamptz not null default now(),
  constraint ilan_sikayetleri_aciklama_gerekli
    check (neden <> 'diger' or char_length(btrim(coalesce(aciklama, ''))) >= 10),
  constraint ilan_sikayetleri_karar_tutarli
    check ((durum = 'yeni') = (karar_zamani is null) and (durum = 'yeni') = (karar_gerekcesi is null))
);

-- Bir kişi aynı ilan için aynı anda tek bekleyen şikâyet taşır.
create unique index ilan_sikayetleri_bekleyen_tekil
  on public.ilan_sikayetleri (gonderi_id, sikayet_eden_id) where durum = 'yeni';
-- Yönetici listeleri: yeniler eskiden yeniye, incelenenler yeniden eskiye.
create index ilan_sikayetleri_yeni_idx on public.ilan_sikayetleri (olusturulma, id)
  where durum = 'yeni';
create index ilan_sikayetleri_incelenen_idx on public.ilan_sikayetleri (karar_zamani desc, id desc)
  where durum <> 'yeni';
create index ilan_sikayetleri_gonderi_idx on public.ilan_sikayetleri (gonderi_id, olusturulma desc);
create index ilan_sikayetleri_eden_idx on public.ilan_sikayetleri (sikayet_eden_id, olusturulma desc);
create index ilan_sikayetleri_karar_veren_idx on public.ilan_sikayetleri (karar_veren_id);

alter table public.ilan_sikayetleri enable row level security;
revoke all on table public.ilan_sikayetleri from anon, authenticated;
grant select, insert, update, delete on table public.ilan_sikayetleri to service_role;
-- Kararı hangi yöneticinin verdiği istemciye açılmaz; işlem kaydında yazar.
grant select (id, gonderi_id, sikayet_eden_id, neden, aciklama, durum, karar_gerekcesi,
              karar_zamani, olusturulma)
  on table public.ilan_sikayetleri to authenticated;
grant insert (gonderi_id, sikayet_eden_id, neden, aciklama)
  on table public.ilan_sikayetleri to authenticated;

create policy "ilan_sikayetleri: şikâyet eden ya da yönetici okur" on public.ilan_sikayetleri
  for select to authenticated
  using (sikayet_eden_id = (select auth.uid()) or (select public.yonetici_mi()));

create policy "ilan_sikayetleri: gördüğü yayındaki ilanı şikâyet eder" on public.ilan_sikayetleri
  for insert to authenticated
  with check (
    sikayet_eden_id = (select auth.uid())
    -- Alt sorgu gonderiler kuralından geçer: görülmeyen ilan şikâyet edilemez.
    and exists (
      select 1 from public.gonderiler g
      where g.id = gonderi_id and g.durum = 'yayinda' and g.sahip_id <> (select auth.uid())
    )
  );

-- Saatte 10 şikâyet; sunucu işlemini atlayıp API'ye yazanı da durdurur (bkz. Faz 4).
create function public.sikayet_sinirini_denetle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('sikayet:' || new.sikayet_eden_id::text, 0));
  if (
    select count(*) from public.ilan_sikayetleri s
    where s.sikayet_eden_id = new.sikayet_eden_id and s.olusturulma > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Saatlik şikâyet sınırı aşıldı.' using errcode = 'PT429';
  end if;
  return new;
end;
$$;

create trigger ilan_sikayetleri_sinir before insert on public.ilan_sikayetleri
  for each row execute function public.sikayet_sinirini_denetle();

-- İlan satırı kilitlenir: kaldırma sürerken gelen şikâyet onun bitmesini bekler ve
-- kaldırılmış ilana yazılamaz. security definer gerekçesi: şikâyet edenin ilan satırını
-- kilitleme yetkisi yoktur. Görünürlüğü RLS denetler.
create function public.sikayet_ilanini_denetle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_durum public.gonderi_durumu;
begin
  select g.durum into v_durum from public.gonderiler g where g.id = new.gonderi_id for share;
  if v_durum is distinct from 'yayinda' then
    raise exception 'İlan yayında değil.' using errcode = '42501';
  end if;
  return null;
end;
$$;

-- Şikâyet edilmiş ilan silinemez; şikâyetleri de birlikte giderdi. Sahibi ilanı kapatabilir.
-- Sunucu yolu (hesap silme) etkilenmez. security definer gerekçesi: ilan sahibi
-- şikâyetleri okuyamaz.
create function public.sikayetli_ilani_koru()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and exists (
    select 1 from public.ilan_sikayetleri s where s.gonderi_id = old.id
  ) then
    raise exception 'Bu ilan silinemez; kapatabilirsiniz.' using errcode = '42501';
  end if;
  return old;
end;
$$;

create trigger gonderiler_sikayet_koru before delete on public.gonderiler
  for each row execute function public.sikayetli_ilani_koru();

create trigger ilan_sikayetleri_ilan after insert on public.ilan_sikayetleri
  for each row execute function public.sikayet_ilanini_denetle();

-- ---------------------------------------------------------------------------
-- Yönetici kararları
--
-- security definer gerekçesi (hepsinde): karar sütunlarına, bildirimlere ve islem_kaydi
-- tablosuna kimsenin yazma yetkisi yoktur. Yöneticilik işlevin başında denetlenir.
-- ---------------------------------------------------------------------------

-- Yöneticiliği ve gerekçeyi denetler, kırpılmış gerekçeyi döndürür. İç işlevdir.
create function public.yonetici_gerekcesi(p_gerekce text)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_gerekce text := btrim(coalesce(p_gerekce, ''), E' \t\r\n');
begin
  if not public.yonetici_mi() then
    raise exception 'Bu işlemi yalnızca yönetici yapar.' using errcode = '42501';
  end if;
  if char_length(v_gerekce) not between 10 and 1000 then
    raise exception 'Gerekçe 10 ile 1000 karakter arasında olmalıdır.' using errcode = 'AN003';
  end if;
  return v_gerekce;
end;
$$;

-- İlanı yayından kaldırır. Geri alınamaz. Bekleyen şikâyetler haklı bulunur, bekleyen
-- teklifler kapanır; ilan sahibine, şikâyet edenlere ve teklif verenlere bildirilir.
create function public.ilan_kaldir(p_gonderi_id uuid, p_gerekce text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_gerekce text := public.yonetici_gerekcesi(p_gerekce);
  v_bugun date := (now() at time zone 'Europe/Istanbul')::date;
  v_ilan public.gonderiler;
begin
  -- Kilit sırası teklif_kabul ile aynıdır: önce ilan, sonra teklifler.
  select g.* into v_ilan from public.gonderiler g where g.id = p_gonderi_id for update;
  if not found or v_ilan.durum = 'kaldirildi' then
    raise exception 'İlan yok ya da zaten kaldırılmış.' using errcode = 'YN001';
  end if;

  update public.gonderiler
  set durum = 'kaldirildi', kaldirma_gerekcesi = v_gerekce, kaldirilma = now()
  where id = p_gonderi_id;

  update public.teklifler t
  set durum = case when t.gecerlilik_tarihi < v_bugun then 'suresi_doldu' else 'ret' end::public.teklif_durumu,
      ret_nedeni = case when t.gecerlilik_tarihi < v_bugun then null
                        else 'İlan yönetici tarafından yayından kaldırıldı.' end
  where t.gonderi_id = p_gonderi_id and t.durum = 'beklemede';

  insert into public.bildirimler (kullanici_id, tur, baslik, govde, baglanti)
  values (v_ilan.sahip_id, 'ilan_kaldirildi', v_ilan.baslik, left(v_gerekce, 500),
          '/gonderi/' || p_gonderi_id);

  with kapanan as (
    update public.ilan_sikayetleri s
    set durum = 'hakli', karar_gerekcesi = v_gerekce, karar_veren_id = v_ben, karar_zamani = now()
    where s.gonderi_id = p_gonderi_id and s.durum = 'yeni'
    returning s.sikayet_eden_id
  )
  insert into public.bildirimler (kullanici_id, tur, baslik)
  select k.sikayet_eden_id, 'sikayet_hakli', v_ilan.baslik from kapanan k;

  insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, gerekce, ayrinti)
  values (v_ben, 'ilan_kaldirildi', 'gonderiler', p_gonderi_id, v_gerekce,
          jsonb_build_object('baslik', v_ilan.baslik, 'sahip_id', v_ilan.sahip_id));
end;
$$;

-- İlanın bekleyen şikâyetlerini yersiz bulur; ilanın durumu değişmez. p_son, yöneticinin
-- ekranda gördüğü en yeni şikâyetin zamanıdır: sonradan gelen şikâyet kapanmaz.
create function public.sikayetleri_yersiz_bul(p_gonderi_id uuid, p_son timestamptz, p_gerekce text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_gerekce text := public.yonetici_gerekcesi(p_gerekce);
  v_ilan public.gonderiler;
  v_sayi integer;
begin
  select g.* into v_ilan from public.gonderiler g where g.id = p_gonderi_id for update;
  if not found or v_ilan.durum = 'kaldirildi' then
    raise exception 'İlan yok ya da kaldırılmış.' using errcode = 'YN001';
  end if;
  if v_ilan.sahip_id = v_ben then
    raise exception 'Kendi ilanınızın şikâyetine karar veremezsiniz.' using errcode = '42501';
  end if;

  with kapanan as (
    update public.ilan_sikayetleri s
    set durum = 'yersiz', karar_gerekcesi = v_gerekce, karar_veren_id = v_ben, karar_zamani = now()
    where s.gonderi_id = p_gonderi_id and s.durum = 'yeni' and s.olusturulma <= p_son
    returning s.sikayet_eden_id
  )
  insert into public.bildirimler (kullanici_id, tur, baslik, govde, baglanti)
  select k.sikayet_eden_id, 'sikayet_yersiz', v_ilan.baslik, left(v_gerekce, 500),
         -- Kapanmış ilanı şikâyet eden açamaz.
         case when v_ilan.durum = 'yayinda' then '/gonderi/' || p_gonderi_id end
  from kapanan k;
  get diagnostics v_sayi = row_count;
  if v_sayi = 0 then
    raise exception 'Bekleyen şikâyet yok.' using errcode = 'YN001';
  end if;

  insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, gerekce, ayrinti)
  values (v_ben, 'sikayet_yersiz', 'gonderiler', p_gonderi_id, v_gerekce,
          jsonb_build_object('baslik', v_ilan.baslik, 'sikayet_sayisi', v_sayi));
end;
$$;

-- Hesabı askıya alır ya da yeniden açar. Yönetici kendini ve başka bir yöneticiyi
-- askıya alamaz; kilitlenen tek yönetici paneli kapatırdı.
create function public.hesap_askisi(p_kullanici_id uuid, p_askida boolean, p_gerekce text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_gerekce text := public.yonetici_gerekcesi(p_gerekce);
  v_askida boolean;
begin
  if p_askida is null then
    raise exception 'Karar seçilmedi.' using errcode = '22023';
  end if;
  -- "no key": ilanı kilitleyip bu profile yabancı anahtarla bakan işlemlerle (teklif_kabul,
  -- ilan_kaldir) çakışmaz; sahip_askisini_yaz() ise yine bekler.
  select p.askiya_alinma is not null into v_askida
  from public.profiller p where p.id = p_kullanici_id for no key update;
  if not found or v_askida = p_askida then
    raise exception 'Hesap yok ya da zaten bu durumda.' using errcode = 'YN001';
  end if;
  if p_kullanici_id = v_ben or (p_askida and exists (
    select 1 from public.kullanici_rolleri r
    where r.kullanici_id = p_kullanici_id and r.rol = 'yonetici'
  )) then
    raise exception 'Yönetici hesabı askıya alınamaz.' using errcode = '42501';
  end if;

  update public.profiller
  set askiya_alinma = case when p_askida then now() end,
      aski_gerekcesi = case when p_askida then v_gerekce end
  where id = p_kullanici_id;
  update public.gonderiler set sahip_askida = p_askida
  where sahip_id = p_kullanici_id and sahip_askida <> p_askida;
  update public.stok_urunleri set sahip_askida = p_askida
  where sahip_id = p_kullanici_id and sahip_askida <> p_askida;

  insert into public.bildirimler (kullanici_id, tur, baslik, govde, baglanti)
  values (p_kullanici_id, case when p_askida then 'hesap_askida' else 'hesap_acildi' end,
          case when p_askida then 'İşlem yapamazsınız' else 'Yeniden işlem yapabilirsiniz' end,
          left(v_gerekce, 500), '/profil');
  insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, gerekce)
  values (v_ben, case when p_askida then 'hesap_askiya_alindi' else 'hesap_acildi' end,
          'profiller', p_kullanici_id, v_gerekce);
end;
$$;

-- ---------------------------------------------------------------------------
-- Doğrulama başvurusu: karar bir kez verilir, gerekçesi sonradan değişmez, yönetici
-- kendi başvurusuna karar veremez.
-- ---------------------------------------------------------------------------
create or replace function public.basvuru_karar_bilgisi()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
begin
  if new.durum is distinct from old.durum then
    if old.durum <> 'beklemede' then
      raise exception 'Karara bağlanmış başvuru yeniden değerlendirilemez.'
        using errcode = '42501';
    end if;
    if old.basvuran_id = v_ben then
      raise exception 'Kendi başvurunuza karar veremezsiniz.' using errcode = '42501';
    end if;
    -- Boş gerekçeyi tablo kısıtı reddeder.
    new.ret_gerekcesi := case when new.durum = 'reddedildi'
      then nullif(btrim(new.ret_gerekcesi, E' \t\r\n'), '') end;
    if char_length(new.ret_gerekcesi) < 10 then
      raise exception 'Gerekçe kısa.' using errcode = 'AN003';
    end if;
    new.inceleyen_id := v_ben;
    new.karar_zamani := now();
  elsif new.ret_gerekcesi is distinct from old.ret_gerekcesi then
    raise exception 'Gerekçe yalnızca kararla birlikte yazılır.' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- Onayın gerekçesi sabittir: yönetici onay penceresinde bu karşılaştırmayı yaptığını onaylar.
create or replace function public.basvuru_kararini_uygula()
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

    insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, gerekce, ayrinti)
    values (
      (select auth.uid()),
      'basvuru_' || new.durum::text,
      'dogrulama_basvurulari',
      new.id,
      case when new.durum = 'onaylandi'
        then 'Vergi levhasındaki ad ve numara başvuruyla karşılaştırıldı, uygun bulundu.'
        else new.ret_gerekcesi end,
      jsonb_build_object('firma_id', new.firma_id)
    );

    insert into public.bildirimler (kullanici_id, tur, baslik, govde, baglanti)
    select new.basvuran_id, 'basvuru_' || new.durum::text, f.ad, left(new.ret_gerekcesi, 500), '/dogrulama'
    from public.firmalar f where f.id = new.firma_id;
  end if;
  return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- İtiraz kararı: gerekçe işlem kaydına da yazılır. Başka değişiklik yoktur (bkz. Faz 9).
-- ---------------------------------------------------------------------------
create or replace function public.itiraz_karar_ver(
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
  insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, gerekce, ayrinti)
  values (v_ben, 'itiraz_karari', 'itirazlar', p_itiraz_id, v_gerekce,
          jsonb_build_object('anlasma_id', v_anlasma.id, 'sonuc', p_sonuc));
end;
$$;

-- Siparişi durdurmayan (olaysız) itiraza API'den doğrudan yazılan karar da kayda geçer.
create function public.olaysiz_itiraz_kararini_kaydet()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, gerekce, ayrinti)
  values ((select auth.uid()), 'itiraz_karari', 'itirazlar', new.id, left(new.karar, 2000),
          jsonb_build_object('anlasma_id', new.anlasma_id));
  return null;
end;
$$;

create trigger itirazlar_olaysiz_karar after update on public.itirazlar
  for each row
  when (new.olay_id is null and new.durum = 'karara_baglandi' and old.durum <> 'karara_baglandi')
  execute function public.olaysiz_itiraz_kararini_kaydet();

-- ---------------------------------------------------------------------------
-- Panel sorguları
-- ---------------------------------------------------------------------------

-- Bekleyen işlerin sayısı, tek sorguda. Çağıranın yetkisiyle sayar.
create function public.yonetim_ozeti()
returns table (bekleyen_basvuru bigint, acik_itiraz bigint, yeni_sikayet bigint)
language plpgsql
stable
set search_path = ''
as $$
begin
  if not public.yonetici_mi() then
    raise exception 'Özeti yalnızca yönetici okur.' using errcode = '42501';
  end if;
  return query select
    (select count(*) from public.dogrulama_basvurulari b where b.durum = 'beklemede'),
    (select count(*) from public.itirazlar i
     where i.olay_id is not null and i.durum <> 'karara_baglandi'),
    (select count(*) from public.ilan_sikayetleri s where s.durum = 'yeni');
end;
$$;

-- Ad ya da firma adıyla kullanıcı arama; sözcük kuralı ilan aramasıyla aynıdır.
create index profiller_arama_idx on public.profiller using gin (public.arama_vektoru(ad_soyad));
create index firmalar_arama_idx on public.firmalar using gin (public.arama_vektoru(ad));

-- security definer gerekçesi: RLS altında metin dizini kullanılamaz (bkz. Faz 5).
-- Yönetici olmayana hata verir.
create function public.kullanici_ara(p_metin text)
returns setof public.profiller
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sorgu tsquery := public.arama_sorgusu(p_metin);
begin
  if not public.yonetici_mi() then
    raise exception 'Kullanıcıları yalnızca yönetici arar.' using errcode = '42501';
  end if;
  return query
    select p.* from public.profiller p
    where p.id in (
      select k.id from public.profiller k where public.arama_vektoru(k.ad_soyad) @@ v_sorgu
      union
      select f.sahip_id from public.firmalar f where public.arama_vektoru(f.ad) @@ v_sorgu
    );
end;
$$;

-- Adı ya da firması uyan kişilerin yaptığı işlemler. Çağıranın yetkisiyle okur.
create function public.islem_kaydi_ara(p_kisi text)
returns setof public.islem_kaydi
language sql
stable
set search_path = ''
as $$
  select k.* from public.islem_kaydi k
  where k.yapan_id in (select a.id from public.kullanici_ara(p_kisi) a);
$$;

-- İşlemi yapan kişi listede tek sorguda gelsin (bkz. Faz 4, ilan). Hesap silinmişse boştur.
create function public.yapan(public.islem_kaydi)
returns setof public.profiller
rows 1
language sql
stable
set search_path = ''
as $$
  select p.* from public.profiller p where p.id = $1.yapan_id;
$$;

-- ---------------------------------------------------------------------------
-- Askı engeli: istemcinin yazabildiği bütün tablolar
--
-- Yeni tablo açan geçiş bu tetikleyiciyi kendisi ekler; askida_eksik_tablolar() boş
-- dönmelidir (yetki testi denetler). hiz_sinirlari yalnızca sunucuya açıktır;
-- islem_kaydi, asıl tabloya yazan işlemle birlikte yazılır.
-- ---------------------------------------------------------------------------
create function public.askida_eksik_tablolar()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select c.relname::text
  from pg_catalog.pg_class c
  where c.relnamespace = 'public'::regnamespace
    and c.relkind in ('r', 'p')
    and c.relname not in ('hiz_sinirlari', 'islem_kaydi')
    and not exists (
      select 1 from pg_catalog.pg_trigger t
      where t.tgrelid = c.oid
        and t.tgfoid = 'public.askida_engelle()'::regprocedure
        and t.tgenabled <> 'D'
    )
  order by c.relname;
$$;

do $$
declare
  v_tablo text;
begin
  for v_tablo in select public.askida_eksik_tablolar() loop
    execute format(
      'create trigger askida_engelle before insert or update or delete on public.%I
       for each statement execute function public.askida_engelle()', v_tablo);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- İşlev yetkileri
-- ---------------------------------------------------------------------------
revoke execute on function
  public.askida_engelle(), public.sahip_askisini_yaz(), public.anlasma_tarafini_denetle(),
  public.sikayet_sinirini_denetle(), public.sikayet_ilanini_denetle(),
  public.sikayetli_ilani_koru(),
  public.teklif_ilan_askisini_denetle(), public.olaysiz_itiraz_kararini_kaydet(),
  public.yonetici_gerekcesi(text), public.askida_eksik_tablolar()
from public, anon, authenticated;
grant execute on function public.askida_eksik_tablolar() to service_role;

revoke execute on function
  public.askida_mi(), public.ilan_kaldir(uuid, text),
  public.sikayetleri_yersiz_bul(uuid, timestamptz, text),
  public.hesap_askisi(uuid, boolean, text), public.yonetim_ozeti(),
  public.kullanici_ara(text), public.islem_kaydi_ara(text), public.yapan(public.islem_kaydi)
from public, anon;
grant execute on function
  public.askida_mi(), public.ilan_kaldir(uuid, text),
  public.sikayetleri_yersiz_bul(uuid, timestamptz, text),
  public.hesap_askisi(uuid, boolean, text), public.yonetim_ozeti(),
  public.kullanici_ara(text), public.islem_kaydi_ara(text), public.yapan(public.islem_kaydi)
to authenticated;
