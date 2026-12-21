-- Faz 13: güvenlik ve performans denetiminin düzeltmeleri.
-- Bulgular ve ölçümler: docs/TEST_RAPORU.md. Düzeltmelerin testleri
-- tests/yetki/denetim.test.ts içindedir.

-- ---------------------------------------------------------------------------
-- Hız sınırı: kullanıcıya ne kadar bekleyeceği söylenebilsin.
--
-- `hiz_siniri_bekle` denemeyi sayar; sınır aşılmadıysa 0, aşıldıysa kalan saniye
-- döner. `hiz_siniri_dene` aynı sayacın evet/hayır biçimidir.
-- ---------------------------------------------------------------------------
create function public.hiz_siniri_bekle(p_anahtar text, p_sinir integer, p_saniye integer)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_sayac integer;
  v_bitis timestamptz;
begin
  -- Süresi dolan kayıtlar birikmesin; bir çağrıda az sayıda satır silinir.
  delete from public.hiz_sinirlari
  where id in (
    select h.id from public.hiz_sinirlari h
    where h.bitis < now() - interval '1 day'
    order by h.bitis
    limit 50
    for update skip locked
  );

  insert into public.hiz_sinirlari as h (anahtar, bitis)
  values (p_anahtar, now() + make_interval(secs => p_saniye))
  on conflict (anahtar) do update
    set sayac = case when h.bitis <= now() then 1 else h.sayac + 1 end,
        bitis = case when h.bitis <= now() then excluded.bitis else h.bitis end
  returning h.sayac, h.bitis into v_sayac, v_bitis;

  if v_sayac <= p_sinir then
    return 0;
  end if;
  return greatest(1, ceil(extract(epoch from v_bitis - now()))::integer);
end;
$$;

create or replace function public.hiz_siniri_dene(p_anahtar text, p_sinir integer, p_saniye integer)
returns boolean
language sql
set search_path = ''
as $$
  select public.hiz_siniri_bekle(p_anahtar, p_sinir, p_saniye) = 0;
$$;

revoke execute on function public.hiz_siniri_bekle(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hiz_siniri_bekle(text, integer, integer) to service_role;

-- API'ye doğrudan yazan kullanıcı da sınırlanır. Sayaç satırlardan değil ayrı
-- tablodan gelir: "ekle, sil, yeniden ekle" döngüsü sınırı aşamaz. Kalan süre
-- hatanın ayrıntısındadır (`details`). Argümanlar: ad, sınır, saniye.
-- Reddedilen yazma sayacı da geri alır; yalnızca başarılı yazma sayılır.
create function public.yazma_siniri()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_bekle integer;
begin
  if v_ben is not null then
    v_bekle := public.hiz_siniri_bekle(
      'yazma:' || tg_argv[0] || ':' || encode(sha256(convert_to(v_ben::text, 'UTF8')), 'hex'),
      tg_argv[1]::integer, tg_argv[2]::integer);
    if v_bekle > 0 then
      raise exception 'Çok sık yazma: %', tg_argv[0] using errcode = 'PT429', detail = v_bekle::text;
    end if;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;
revoke execute on function public.yazma_siniri() from public, anon, authenticated;

-- İlan ve şikâyet sınırları satır sayardı; ilanınki silerek aşılabiliyordu.
drop trigger gonderiler_sinir on public.gonderiler;
drop function public.ilan_sinirini_denetle();
create trigger gonderiler_sinir before insert on public.gonderiler
  for each row execute function public.yazma_siniri('ilan', '20', '3600');
drop function public.sikayet_sinirini_denetle() cascade;
create trigger ilan_sikayetleri_sinir before insert on public.ilan_sikayetleri
  for each row execute function public.yazma_siniri('sikayet', '10', '3600');

-- Teklif verip geri çekerek alıcıya sınırsız bildirim gönderilebiliyordu.
create trigger teklifler_sinir before insert on public.teklifler
  for each row execute function public.yazma_siniri('teklif', '60', '3600');
create trigger stok_urunleri_sinir before insert on public.stok_urunleri
  for each row execute function public.yazma_siniri('urun', '120', '3600');
-- Metin değişikliği vektör işi doğurur; sınırsızken başkalarının sırasını tıkıyordu.
create trigger firmalar_sinir before update of ad, sehir, ilce, aciklama, yetenekler, kapora_orani
  on public.firmalar for each row execute function public.yazma_siniri('firma', '60', '3600');
create trigger gonderiler_duzenleme_sinir before update of baslik, aciklama
  on public.gonderiler for each row execute function public.yazma_siniri('ilan_duzenle', '120', '3600');
create trigger stok_urunleri_duzenleme_sinir before update of ad, aciklama
  on public.stok_urunleri for each row execute function public.yazma_siniri('urun_duzenle', '240', '3600');
-- Rol değişimi silinemeyen işlem kaydına yazılır; kayıt şişirilebiliyordu.
create trigger kullanici_rolleri_sinir before insert or delete on public.kullanici_rolleri
  for each row execute function public.yazma_siniri('rol', '30', '3600');
create trigger dogrulama_basvurulari_sinir before insert on public.dogrulama_basvurulari
  for each row execute function public.yazma_siniri('basvuru', '10', '3600');
create trigger kapora_kayitlari_sinir before insert on public.kapora_kayitlari
  for each row execute function public.yazma_siniri('kapora', '60', '3600');
create trigger itirazlar_sinir before insert on public.itirazlar
  for each row execute function public.yazma_siniri('itiraz', '30', '3600');

-- ---------------------------------------------------------------------------
-- Uzun metinle işlemci tüketme: BEFORE tetikleyicisi, uzunluk kısıtından ve RLS'ten
-- önce çalışır. 200 bin karakterlik "5 5 5…" metninde gizleme 11,5 sn sürüyordu.
-- Uzunluk artık gizlemeden önce denetlenir.
-- ---------------------------------------------------------------------------
create or replace function public.mesaji_hazirla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_ilk timestamptz;
  v_sayi integer;
begin
  if char_length(new.icerik) > 2000 then
    raise exception 'new row violates check constraint "mesajlar_icerik_uzunluk"'
      using errcode = '23514', constraint = 'mesajlar_icerik_uzunluk';
  end if;

  if v_ben is not null then
    perform pg_advisory_xact_lock(hashtextextended('mesaj:' || v_ben::text, 0));
    select count(*), min(m.olusturulma) into v_sayi, v_ilk from public.mesajlar m
    where m.gonderen_id = v_ben and m.olusturulma > now() - interval '1 minute';
    if v_sayi >= 30 then
      raise exception 'Dakikalık mesaj sınırı aşıldı.' using errcode = 'PT429',
        detail = greatest(1, ceil(extract(epoch from v_ilk + interval '1 minute' - now())))::text;
    end if;
  end if;

  if not exists (
    select 1 from public.sohbetler s where s.id = new.sohbet_id and s.anlasma_id is not null
  ) then
    new.icerik := public.iletisim_maskele(new.icerik);
  end if;
  return new;
end;
$$;

-- Puan yorumunda da aynı açık vardı. Tetikleyiciler ad sırasıyla çalışır; bu, gizlemeden önce gelir.
create function public.puan_yorumunu_sinirla()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if char_length(new.yorum) > 1000 then
    raise exception 'new row violates check constraint "puanlar_yorum_uzunluk"'
      using errcode = '23514', constraint = 'puanlar_yorum_uzunluk';
  end if;
  return new;
end;
$$;
revoke execute on function public.puan_yorumunu_sinirla() from public, anon, authenticated;
create trigger a_puanlar_yorum_uzunluk before insert on public.puanlar
  for each row execute function public.puan_yorumunu_sinirla();

-- ---------------------------------------------------------------------------
-- Boyut sınırları: yetenek metni ve satır sayısı yalnızca uygulamada sınırlıydı.
-- ---------------------------------------------------------------------------
create function public.yetenekler_gecerli(p_yetenekler text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(bool_and(coalesce(char_length(y), 0) between 1 and 60), true)
  from unnest(p_yetenekler) y;
$$;
revoke execute on function public.yetenekler_gecerli(text[]) from public, anon;
grant execute on function public.yetenekler_gecerli(text[]) to authenticated, service_role;
alter table public.firmalar
  add constraint firmalar_yetenek_uzunluk check (public.yetenekler_gecerli(yetenekler));

-- Üst kayıt kilitlenir; eşzamanlı eklemeler birbirini görür.
create function public.satir_sayisini_sinirla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'gonderi_parcalari' then
    perform 1 from public.gonderiler g where g.id = new.gonderi_id for no key update;
    if (select count(*) from public.gonderi_parcalari p where p.gonderi_id = new.gonderi_id) > 20 then
      raise exception 'new row violates check constraint "gonderi_parcalari_sayi"'
        using errcode = '23514', constraint = 'gonderi_parcalari_sayi';
    end if;
  else
    perform 1 from public.stok_urunleri s where s.id = new.stok_urunu_id for no key update;
    if (select count(*) from public.fiyat_kademeleri k where k.stok_urunu_id = new.stok_urunu_id) > 10 then
      raise exception 'new row violates check constraint "fiyat_kademeleri_sayi"'
        using errcode = '23514', constraint = 'fiyat_kademeleri_sayi';
    end if;
  end if;
  return null;
end;
$$;
revoke execute on function public.satir_sayisini_sinirla() from public, anon, authenticated;
create trigger gonderi_parcalari_sayi after insert on public.gonderi_parcalari
  for each row execute function public.satir_sayisini_sinirla();
create trigger fiyat_kademeleri_sayi after insert on public.fiyat_kademeleri
  for each row execute function public.satir_sayisini_sinirla();

-- ---------------------------------------------------------------------------
-- Dekont: yolu yazılan dosya gerçekten yüklenmiş olmalıdır (Faz 7'den kalan açık).
-- ---------------------------------------------------------------------------
create or replace function public.kapora_gonder(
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
  if p_dekont_yolu is not null and not exists (
    select 1 from storage.objects o where o.bucket_id = 'dekontlar' and o.name = p_dekont_yolu
  ) then
    raise exception 'new row violates check constraint "kapora_kayitlari_dekont_yok"'
      using errcode = '23514', constraint = 'kapora_kayitlari_dekont_yok';
  end if;

  insert into public.kapora_kayitlari (
    anlasma_id, gonderen_id, tutar_kurus, gonderim_tarihi, dekont_yolu, olay_id
  ) values (
    p_anlasma_id, v_anlasma.alici_id, v_anlasma.kapora_tutari_kurus, p_gonderim_tarihi,
    p_dekont_yolu, v_olay
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Teklifli talebin korunması
--
-- * İptal edilen anlaşmanın teklifi adedi artık kilitlemez (Faz 7'den kalan eksik).
-- * Geçerli bekleyen teklif varken talebin açıklaması ve parçaları değişmez: alıcı,
--   firmanın görmediği koşulu yazıp teklifi hemen kabul edebiliyordu. Başlık değişebilir.
-- ---------------------------------------------------------------------------
create function public.teklif_kilitli(p_gonderi_id uuid, p_parca_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.teklifler t
    where t.gonderi_id = p_gonderi_id and t.parca_id is not distinct from p_parca_id
      and (t.durum = 'beklemede' or (t.durum = 'kabul' and not exists (
        select 1 from public.anlasmalar a where a.teklif_id = t.id and a.durum = 'iptal')))
  );
$$;

-- `p_parca_id` boşsa talebin herhangi bir teklifi, doluysa o parçanın ya da tamamının teklifi.
create function public.gecerli_teklif_var(p_gonderi_id uuid, p_parca_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.teklifler t
    where t.gonderi_id = p_gonderi_id and t.durum = 'beklemede'
      and t.gecerlilik_tarihi >= (now() at time zone 'Europe/Istanbul')::date
      and (p_parca_id is null or t.parca_id is null or t.parca_id = p_parca_id)
  );
$$;
revoke execute on function public.teklif_kilitli(uuid, uuid), public.gecerli_teklif_var(uuid, uuid)
  from public, anon, authenticated;

create or replace function public.teklifli_ilani_koru()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.adet <> old.adet and public.teklif_kilitli(new.id, null) then
    raise exception 'new row violates check constraint "gonderiler_teklifli_adet"'
      using errcode = '23514', constraint = 'gonderiler_teklifli_adet';
  end if;
  if new.aciklama <> old.aciklama and public.gecerli_teklif_var(new.id, null) then
    raise exception 'new row violates check constraint "gonderiler_teklifli_icerik"'
      using errcode = '23514', constraint = 'gonderiler_teklifli_icerik';
  end if;
  if new.durum = 'yayinda' and old.durum <> 'yayinda' and public.ilan_anlasmasi_tamam(new.id) then
    raise exception 'new row violates check constraint "gonderiler_anlasma_tamam"'
      using errcode = '23514', constraint = 'gonderiler_anlasma_tamam';
  end if;
  return new;
end;
$$;
drop trigger gonderiler_teklif_koru on public.gonderiler;
create trigger gonderiler_teklif_koru before update of adet, durum, aciklama on public.gonderiler
  for each row execute function public.teklifli_ilani_koru();

create or replace function public.teklifli_parcayi_koru()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parca public.gonderi_parcalari;
begin
  if tg_op = 'DELETE' then
    v_parca := old;
  else
    v_parca := new;
  end if;
  if tg_op = 'UPDATE' then
    if new.adet <> old.adet and public.teklif_kilitli(new.gonderi_id, new.id) then
      raise exception 'new row violates check constraint "gonderi_parcalari_teklifli_adet"'
        using errcode = '23514', constraint = 'gonderi_parcalari_teklifli_adet';
    end if;
    if (new.ad, new.aciklama, new.adet) is not distinct from (old.ad, old.aciklama, old.adet) then
      return new;
    end if;
  end if;
  -- Kendi teklifi olan parçanın silinmesini `teklifler_parca_fk` engeller.
  if tg_op = 'DELETE' and exists (select 1 from public.teklifler t where t.parca_id = old.id) then
    return old;
  end if;
  -- İlanın kendisi siliniyorsa parçaları zincirleme gider.
  if (select auth.uid()) is not null
     and exists (select 1 from public.gonderiler g where g.id = v_parca.gonderi_id)
     and public.gecerli_teklif_var(v_parca.gonderi_id, v_parca.id) then
    raise exception 'new row violates check constraint "gonderi_parcalari_teklifli_icerik"'
      using errcode = '23514', constraint = 'gonderi_parcalari_teklifli_icerik';
  end if;
  return v_parca;
end;
$$;
drop trigger gonderi_parcalari_teklif_koru on public.gonderi_parcalari;
create trigger gonderi_parcalari_teklif_koru before insert or update or delete on public.gonderi_parcalari
  for each row execute function public.teklifli_parcayi_koru();

-- Teklifi üzerinden yazışılmış ilan silinemez: karşı tarafın mesajları da silinirdi.
create or replace function public.sikayetli_ilani_koru()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and (
    exists (select 1 from public.ilan_sikayetleri s where s.gonderi_id = old.id)
    or exists (
      select 1 from public.teklifler t
      join public.sohbetler s on s.teklif_id = t.id
      join public.mesajlar m on m.sohbet_id = s.id
      where t.gonderi_id = old.id)
  ) then
    raise exception 'Bu ilan silinemez; kapatabilirsiniz.' using errcode = '42501';
  end if;
  return old;
end;
$$;

-- ---------------------------------------------------------------------------
-- Kapora oranı teklifle birlikte sabitlenir. Kabul anında firmadan okunurken firma,
-- alıcı kabul etmeden hemen önce oranı yükseltebiliyordu. Oranı tetikleyici yazar;
-- istemcinin yazma yetkisi yoktur. Teklif düzenlenince firmanın güncel oranı alınır.
-- ---------------------------------------------------------------------------
alter table public.teklifler disable trigger user;
alter table public.teklifler add column kapora_orani smallint not null default 30
  constraint teklifler_kapora_orani_gecerli check (kapora_orani in (10, 30, 50));
update public.teklifler t set kapora_orani = f.kapora_orani
from public.firmalar f where f.sahip_id = t.veren_id and f.kapora_orani <> t.kapora_orani;
alter table public.teklifler enable trigger user;
grant select (kapora_orani) on public.teklifler to authenticated;

create function public.teklif_kapora_oranini_yaz()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.kapora_orani := coalesce(
    (select f.kapora_orani from public.firmalar f where f.sahip_id = new.veren_id), 30);
  return new;
end;
$$;
revoke execute on function public.teklif_kapora_oranini_yaz() from public, anon, authenticated;
create trigger teklifler_kapora_orani before insert or update of
  birim_fiyat_kurus, en_az_adet, sure_gun, numune, kalip_maliyeti_kurus, not_metni,
  numune_ucreti_kurus, gecerlilik_tarihi on public.teklifler
  for each row execute function public.teklif_kapora_oranini_yaz();

do $$
declare
  v_tanim text := pg_get_functiondef('public.teklif_kabul(uuid, timestamptz)'::regprocedure);
  v_yeni text;
begin
  -- Uzun işlevin yalnızca oranı okuyan iki satırı değişir.
  v_yeni := replace(v_tanim,
    'select f.kapora_orani into v_kapora from public.firmalar f where f.sahip_id = v_teklif.veren_id;',
    'v_kapora := v_teklif.kapora_orani;');
  v_yeni := replace(v_yeni, 'coalesce(v_kapora, 30)', 'v_kapora');
  if v_yeni = v_tanim or v_yeni like '%public.firmalar%' then
    raise exception 'teklif_kabul beklenen biçimde değil.';
  end if;
  execute v_yeni;
end;
$$;

-- ---------------------------------------------------------------------------
-- Yönetici tek bir stok ürününü kaldırır (Faz 10'dan kalan eksik). Kalıp
-- ilan_kaldir ile aynıdır. Kaldırılan ürün geri konamaz ve düzenlenemez.
-- ---------------------------------------------------------------------------
alter table public.stok_urunleri
  add column kaldirilma timestamptz,
  add column kaldirma_gerekcesi text
    constraint stok_urunleri_kaldirma_gerekcesi_uzunluk check (char_length(kaldirma_gerekcesi) <= 1000),
  add constraint stok_urunleri_kaldirildi check (kaldirilma is null or not aktif);

create function public.urun_kaldir(p_urun_id uuid, p_gerekce text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ben uuid := (select auth.uid());
  v_gerekce text := public.yonetici_gerekcesi(p_gerekce);
  v_urun public.stok_urunleri;
begin
  select s.* into v_urun from public.stok_urunleri s where s.id = p_urun_id for update;
  if not found or v_urun.kaldirilma is not null then
    raise exception 'Ürün yok ya da zaten kaldırılmış.' using errcode = 'YN001';
  end if;

  update public.stok_urunleri
  set aktif = false, kaldirilma = now(), kaldirma_gerekcesi = v_gerekce
  where id = p_urun_id;

  insert into public.bildirimler (kullanici_id, tur, baslik, govde, baglanti)
  values (v_urun.sahip_id, 'urun_kaldirildi', v_urun.ad, left(v_gerekce, 500), '/stok/' || p_urun_id);
  insert into public.islem_kaydi (yapan_id, eylem, hedef_tablo, hedef_id, gerekce, ayrinti)
  values (v_ben, 'urun_kaldirildi', 'stok_urunleri', p_urun_id, v_gerekce,
          jsonb_build_object('baslik', v_urun.ad, 'sahip_id', v_urun.sahip_id));
end;
$$;
revoke execute on function public.urun_kaldir(uuid, text) from public, anon;
grant execute on function public.urun_kaldir(uuid, text) to authenticated;

drop policy "stok_urunleri: sahibi düzenler" on public.stok_urunleri;
create policy "stok_urunleri: sahibi düzenler" on public.stok_urunleri
  for update to authenticated
  using (sahip_id = (select auth.uid()) and kaldirilma is null)
  with check (sahip_id = (select auth.uid()) and kaldirilma is null);
drop policy "stok_urunleri: sahibi siler" on public.stok_urunleri;
create policy "stok_urunleri: sahibi siler" on public.stok_urunleri
  for delete to authenticated
  using (sahip_id = (select auth.uid()) and kaldirilma is null);

-- ---------------------------------------------------------------------------
-- Depo: herkese açık görsel deposunun listesi (kullanıcı kimlikleri ve katalogdan
-- kaldırılmış ürünler) ziyaretçiye kapanır; görsel adresiyle açılmaya devam eder.
-- Bir hesap depolara doğrudan saatte en çok 30 dosya yükler.
-- ---------------------------------------------------------------------------
drop policy "urun-gorselleri: herkes okur" on storage.objects;
create policy "urun-gorselleri: sahibi listeler" on storage.objects
  for select to authenticated
  using (bucket_id = 'urun-gorselleri' and (storage.foldername(name))[1] = (select auth.uid())::text);

create function public.yukleme_hakki_var()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) < 30 from storage.objects o
  where o.bucket_id = any (array['vergi-levhalari', 'dekontlar', 'itiraz-ekleri', 'urun-gorselleri'])
    and o.name collate "C" >= (select auth.uid())::text || '/'
    and o.name collate "C" < (select auth.uid())::text || '0'
    and o.created_at > now() - interval '1 hour';
$$;
revoke execute on function public.yukleme_hakki_var() from public, anon;
grant execute on function public.yukleme_hakki_var() to authenticated;
create policy "saatlik yükleme sınırı" on storage.objects
  as restrictive for insert to authenticated
  with check ((select public.yukleme_hakki_var()));

-- ---------------------------------------------------------------------------
-- Benzerlik araması
--
-- * Aranan metnin sözcük vektörü saklanır. Her istekte satır ve kök başına yeniden
--   hesaplanıyordu; 10.000 ilanda "Size uygun" 2–5,5 sn sürüyordu.
-- * firma_ara yalnızca üretici ve toptancı arar; başka rolü soran, firma sahibinin
--   gizli rolünü öğrenebiliyordu.
-- * uygun_talepler hesabın en yeni 30 kaydına bakar (100'dü).
-- ---------------------------------------------------------------------------
alter table public.arama_kayitlari
  add column sozcukler tsvector generated always as (public.arama_vektoru(metin)) stored;
drop index public.arama_kayitlari_metin_idx;
create index arama_kayitlari_sozcuk_idx on public.arama_kayitlari using gin (sozcukler);

do $$
declare
  v_degisiklik record;
  v_eski text;
  v_yeni text;
begin
  for v_degisiklik in
    select * from (values
      ('kayit_eslestir', 'public.arama_vektoru(k.metin)', 'k.sozcukler'),
      ('uygun_talepler', 'order by k.guncellenme desc, k.id limit 100',
                         'order by k.guncellenme desc, k.id limit 30'),
      ('firma_ara', 'p_roller, 100) e',
                    'array(select r from unnest(p_roller) r where r in (''uretici'', ''toptanci'')), 100) e')
    ) as d (ad, once, sonra)
  loop
    select pg_get_functiondef(p.oid) into strict v_eski from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname = v_degisiklik.ad;
    v_yeni := replace(v_eski, v_degisiklik.once, v_degisiklik.sonra);
    if v_yeni = v_eski then
      raise exception '% beklenen biçimde değil.', v_degisiklik.ad;
    end if;
    execute v_yeni;
  end loop;
end;
$$;
