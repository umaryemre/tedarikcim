-- Büyük örnek veri: 10.000 ilan, 20.000 teklif, 2.000 sipariş, 5.000 ürün, 20.000
-- bildirim. YALNIZCA YEREL ÖLÇÜM İÇİNDİR; seed.sql yüklü olmalıdır.
--
--   docker exec -i supabase_db_tedarikcim psql -U supabase_admin -d postgres < scripts/buyuk-veri.sql
--   npm run olc:sorgu
--   npm run db:sifirla        # örnek veriye geri dönmek için
--
-- Tetikleyiciler kapalı çalışır: sınırlar ve bildirimler toplu eklemeyi durdurmasın.
\set ON_ERROR_STOP on
begin;
set local search_path = public, extensions;
set local session_replication_role = replica;
select setseed(0.42);

create temp table kisi on commit drop as
select r.rol, r.kullanici_id as id, row_number() over (partition by r.rol order by r.kullanici_id) - 1 as sira,
       count(*) over (partition by r.rol) as sayi
from public.kullanici_rolleri r where r.rol <> 'yonetici';
create temp table kat on commit drop as
select id, row_number() over (order by sira) - 1 as sira, count(*) over () as sayi from public.kategoriler;
create temp table kalip on commit drop as
select baslik, aciklama, row_number() over (order by id) - 1 as sira, count(*) over () as sayi from public.gonderiler;

create temp table yeni_ilan on commit drop as
select gen_random_uuid() as id, n,
       (case when n % 20 < 9 then 'uretim_talebi' when n % 20 < 16 then 'toptan_alim' else 'stok_ilani' end)::public.gonderi_turu as tur,
       now() - make_interval(mins => n * 50) as zaman
from generate_series(1, 10000) as n;

insert into public.gonderiler (id, sahip_id, tur, baslik, aciklama, kategori_id, adet, sehir, gorunurluk, durum, olusturulma, guncellenme)
select y.id, k.id, y.tur, left(b.baslik, 140) || ' ' || y.n, b.aciklama, c.id, 100 + y.n % 5000,
       (array['Bursa','İstanbul','İzmir','Ankara','Konya'])[1 + y.n % 5],
       (case when y.n % 7 = 0 then 'dogrulanmis' else 'herkes' end)::public.gorunurluk,
       (case when y.n % 10 = 0 then 'kapandi' else 'yayinda' end)::public.gonderi_durumu, y.zaman, y.zaman
from yeni_ilan y
join kisi k on k.rol = (case when y.tur = 'stok_ilani' then 'toptanci' else 'alici' end)::public.rol
  and k.sira = (y.n / 20) % k.sayi
join kat c on c.sira = y.n % c.sayi
join kalip b on b.sira = y.n % b.sayi;

insert into public.gonderi_parcalari (gonderi_id, ad, aciklama, adet, sira)
select y.id, 'Parça ' || p, 'Ölçüm verisi', 100 * p, p
from yeni_ilan y cross join generate_series(1, 3) p
where y.tur = 'uretim_talebi' and y.n % 4 = 0;

create temp table yeni_teklif on commit drop as
select gen_random_uuid() as id, y.id as gonderi_id, k.id as veren_id, y.n, t, y.zaman + interval '1 hour' as zaman
from yeni_ilan y cross join generate_series(0, 2) t
join kisi k on k.rol = (case when y.tur = 'uretim_talebi' then 'uretici' else 'toptanci' end)::public.rol
  and k.sira = (y.n + t * 7) % k.sayi
where y.tur <> 'stok_ilani' and (t < 2 or y.n % 2 = 0);

insert into public.teklifler (id, gonderi_id, veren_id, birim_fiyat_kurus, en_az_adet, sure_gun, durum, olusturulma, guncellenme)
select id, gonderi_id, veren_id, 1000 + n % 9000, 50, 10 + n % 40,
       (case when n % 4 = 1 and t = 0 then 'kabul' else 'beklemede' end)::public.teklif_durumu, zaman, zaman
from yeni_teklif;

insert into public.anlasmalar (teklif_id, gonderi_id, alici_id, saglayici_id, adet, birim_fiyat_kurus, kapora_orani, durum, tur, baslik, alici_ad, saglayici_ad, olusturulma, guncellenme)
select t.id, t.gonderi_id, g.sahip_id, t.veren_id, g.adet, 1000 + t.n % 9000, 30,
       (array['anlasildi','kapora_gonderildi','uretimde','teslim_edildi','tamamlandi'])[1 + t.n % 5]::public.anlasma_durumu,
       g.tur, g.baslik, 'Örnek Alıcı', 'Örnek Firma', t.zaman, t.zaman
from yeni_teklif t join public.gonderiler g on g.id = t.gonderi_id
where t.n % 4 = 1 and t.t = 0;
insert into public.anlasma_olaylari (anlasma_id, yeni_durum, yapan_id, olusturulma)
select a.id, 'anlasildi', a.alici_id, a.olusturulma + make_interval(mins => s)
from public.anlasmalar a cross join generate_series(1, 5) s;

create temp table yeni_urun on commit drop as
select gen_random_uuid() as id, n from generate_series(1, 5000) n;
insert into public.stok_urunleri (id, sahip_id, kategori_id, ad, birim, stok_adedi, aktif, olusturulma, guncellenme)
select u.id, k.id, c.id, 'Ölçüm ürünü ' || u.n, 'adet', u.n, u.n % 12 <> 0,
       now() - make_interval(mins => u.n * 90), now()
from yeni_urun u
join kisi k on k.rol = 'toptanci' and k.sira = u.n % k.sayi
join kat c on c.sira = u.n % c.sayi;
insert into public.fiyat_kademeleri (stok_urunu_id, en_az_adet, birim_fiyat_kurus)
select u.id, 100 * s, 5000 - 500 * s from yeni_urun u cross join generate_series(1, 3) s;

insert into public.bildirimler (kullanici_id, tur, baslik, okundu, olusturulma)
select k.id, 'yeni_teklif', 'Ölçüm bildirimi ' || n, n % 5 <> 0, now() - make_interval(mins => n * 20)
from generate_series(1, 20000) n
join (select id, row_number() over (order by id) - 1 as sira, count(*) over () as sayi from (select distinct id from kisi) d) k
  on k.sira = n % k.sayi;

-- Aranan talepler. Vektör, örnek verideki vektörlerin gürültülü kopyasıdır
-- (`npm run ai:vektor` çalışmadıysa boş kalır, yalnızca sözcükler aranır).
create temp table vek on commit drop as
select vektor, row_number() over (order by id) - 1 as sira, count(*) over () as sayi
from public.arama_kayitlari where vektor is not null and tur in ('talep', 'parca');
insert into public.arama_kayitlari (tur, gonderi_id, metin, vektor)
select 'talep', g.id, left(g.baslik || '. ' || g.aciklama, 1500),
       case when v.vektor is null then null else extensions.l2_normalize(v.vektor + (
         select array_agg(x.d)::real[]::extensions.vector(768)
         from (select (random() - 0.5) * 0.02 + 0 * y.n as d from generate_series(1, 768)) x
       )) end
from yeni_ilan y join public.gonderiler g on g.id = y.id
left join vek v on v.sira = y.n % v.sayi
where y.tur <> 'stok_ilani';

commit;
analyze;
select (select count(*) from public.gonderiler) as ilan, (select count(*) from public.teklifler) as teklif,
       (select count(*) from public.anlasmalar) as anlasma, (select count(*) from public.stok_urunleri) as urun,
       (select count(*) from public.arama_kayitlari where vektor is not null) as vektorlu;
