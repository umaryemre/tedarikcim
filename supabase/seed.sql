-- Örnek veri. YALNIZCA YEREL GELİŞTİRME İÇİNDİR; canlı projede çalıştırılmaz.
--
-- `npm run db:sifirla` geçişleri ve bu dosyayı sırayla yükler.
-- Tekrar çalıştırılabilir: önce örnek hesapları (…@ornek.tedarikcim.test) siler,
-- bağlı satırlar zincirleme silinir, sonra yeniden kurar.
--
-- İçerik: 50 üretici, 20 toptancı, 10 alıcı, 1 yönetici, 31 talep (19 üretim,
-- 12 toptan alım), ilk 30 talebin her birine 2 teklif, toptancı başına 3 stok ürünü.
--
-- Deneme hesapları (yalnızca yerel; ortak parola: Deneme1234!):
--   demo.alici@ornek.tedarikcim.test     alıcı
--   demo.uretici@ornek.tedarikcim.test   üretici
--   demo.toptanci@ornek.tedarikcim.test  toptancı
--   demo.yonetici@ornek.tedarikcim.test  yönetici
-- Diğer hesaplar: alici02…alici10, uretici02…uretici50, toptanci02…toptanci20
-- (aynı alan adı, aynı parola).

do $seed$
declare
  c_parola constant text := 'Deneme1234!';
  c_alan constant text := '@ornek.tedarikcim.test';

  soyadlar constant text[] := array[
    'Yıldız','Demir','Kaya','Aksoy','Özkan','Çelik','Arslan','Koç','Aydın','Şahin',
    'Polat','Erdoğan','Güneş','Taş','Doğan','Kılıç','Yalçın','Korkmaz','Özdemir','Tekin',
    'Bulut','Karaca','Aslan','Uçar','Çakır'];
  sehirler constant text[] := array[
    'Bursa','İstanbul','Gaziantep','Denizli','Kayseri','İzmir','Konya','Kocaeli',
    'Ankara','Adana','Manisa','Tekirdağ'];
  kat_adlari constant text[] := array[
    'Tekstil ve Konfeksiyon','Mobilya','Plastik ve Ambalaj','Metal İşleme','Gıda',
    'Elektrik ve Aydınlatma','Deri ve Ayakkabı','Ev Tekstili','Kozmetik ve Temizlik',
    'İnşaat Malzemeleri'];
  kat_slugs constant text[] := array[
    'tekstil-konfeksiyon','mobilya','plastik-ambalaj','metal-isleme','gida',
    'elektrik-aydinlatma','deri-ayakkabi','ev-tekstili','kozmetik-temizlik','insaat-malzemeleri'];
  sektor_sozcuk constant text[] := array[
    'Tekstil','Mobilya','Plastik','Metal','Gıda','Elektrik','Deri','Ev Tekstili','Kimya','Yapı'];
  yetenek_kume constant text[] := array[
    'Seri üretim','Özel tasarım','Hızlı numune','İhracat deneyimi','Kalıp yapımı',
    'Özel etiket','Kalite belgeli','Kısa teslim süresi'];
  -- Üreticinin ne ürettiği: sektör başına 5 cümle, kat_adlari sırasıyla.
  uzmanliklar constant text[] := array[
    'İş tulumu, iş önlüğü ve reflektörlü yelek dikiyoruz.',
    'Penye tişört, sweatshirt ve eşofman üretiyoruz.',
    'Süblimasyon baskılı forma, şort ve spor giyim üretiyoruz.',
    'Organik pamuktan bebek giyimi ve zıbın dikiyoruz.',
    'Polar mont, softshell ve yağmurluk üretiyoruz.',
    'MDF ve suntalam masa tablası üretiyor, CNC kesim ve kenar bantlama yapıyoruz.',
    'Masif meşe ve cevizden yemek masası ve sandalye üretiyoruz.',
    'Ofis koltuğu için sünger, kumaş ve deri döşeme yapıyoruz.',
    'Okul sırası, öğrenci sandalyesi ve yazı tahtası üretiyoruz.',
    'Alüminyum çerçeveli ve rattan bahçe mobilyası üretiyoruz.',
    'Plastik enjeksiyon kalıplama ile ayak pabucu, tapa ve kapak üretiyoruz.',
    'Gıdaya uygun plastik saklama kabı ve kova üretiyoruz.',
    'Oluklu mukavva koli ve baskılı karton kutu üretiyoruz.',
    'Geri dönüşümlü bez torba, file ve alışveriş çantası üretiyoruz.',
    'PET şişe şişirme ve streç film üretimi yapıyoruz.',
    'Çelik profilden iskelet ve masa ayağı için lazer kesim, büküm ve kaynak yapıyoruz.',
    'CNC torna ve freze ile alüminyum bağlantı parçası işliyoruz.',
    'Paslanmaz çelik mutfak tezgâhı, evye ve raf üretiyoruz.',
    'Elektrostatik toz boya ve galvaniz kaplama yapıyoruz.',
    'Sac şekillendirme, pres baskı ve metal dolap üretimi yapıyoruz.',
    'Kuru kayısı, incir ve kuruyemiş işleyip paketliyoruz.',
    'Ayçiçek yağı ve zeytinyağı dolumu yapıyoruz.',
    'Makarna, bulgur ve bakliyat üretip paketliyoruz.',
    'Reçel, bal ve kahvaltılık sos üretiyoruz.',
    'Fason bisküvi, çikolata ve lokum üretiyoruz.',
    'Elektronik kart dizgisi, motor sürücü ve kumanda üretiyoruz.',
    'LED panel ve ofis aydınlatması üretiyoruz.',
    'Sokak armatürü ve dış mekân projektörü üretiyoruz.',
    'Lineer motor ve elektrikli kaldırma kolonu montajı yapıyoruz.',
    'Kablo demeti, elektrik panosu ve priz grubu üretiyoruz.',
    'Hakiki deriden kadın çantası ve cüzdan üretiyoruz.',
    'Çelik burunlu iş ayakkabısı ve bot üretiyoruz.',
    'Deri kemer, saat kayışı ve anahtarlık üretiyoruz.',
    'Deri ve nitril kaplı iş eldiveni üretiyoruz.',
    'Spor ayakkabı, terlik ve taban üretiyoruz.',
    'Oteller için havlu, bornoz ve paspas dokuyoruz.',
    'Nevresim takımı, çarşaf ve yastık kılıfı dikiyoruz.',
    'Perde, tül ve döşemelik kumaş dokuyoruz.',
    'Pike, battaniye ve yatak örtüsü üretiyoruz.',
    'Makine halısı, kilim ve yolluk üretiyoruz.',
    'Sıvı sabun, şampuan ve duş jeli dolumu ve etiketlemesi yapıyoruz.',
    'Çamaşır suyu, deterjan ve yüzey temizleyici üretiyoruz.',
    'Cilt bakım kremi, serum ve kozmetik ürün üretiyoruz.',
    'Kolonya, dezenfektan ve ıslak mendil üretiyoruz.',
    'Sanayi tipi yağ çözücü ve oto bakım kimyasalı üretiyoruz.',
    'Prefabrik cephe paneli ve sandviç panel üretiyoruz.',
    'Seramik fayans ve porselen karo üretiyoruz.',
    'Ahşap palet ve sevkiyat sandığı üretiyoruz.',
    'Alçıpan, asma tavan ve bölme duvar üretiyoruz.',
    'PVC pencere, kapı ve panjur üretiyoruz.'];
  urunler constant text[] := array[
    'Pamuklu iş tulumu','Polar mont','Penye tişört',
    'Ergonomik ofis sandalyesi','Çalışma masası 140x70','Metal arşiv dolabı',
    'Oluklu mukavva koli 40x30x30','Streç film 500 mm','PET şişe 500 ml',
    'Galvaniz sac 1,5 mm','Paslanmaz boru 40 mm','Civata seti M8',
    'Ayçiçek yağı 5 L','Bulgur 25 kg çuval','Makarna 500 g koli',
    'LED panel 60x60','Kablo 3x2,5 mm NYY','Sensörlü armatür',
    'Hakiki deri iş eldiveni','Çelik burunlu iş ayakkabısı','Deri kemer',
    'Çift kişilik nevresim takımı','Banyo havlusu 70x140','Pamuklu pike',
    'Sıvı el sabunu 5 L','Çamaşır suyu 4 L','Yüzey temizleyici 750 ml',
    'Seramik fayans 30x60','Çimento 50 kg','İnşaat demiri 12 mm'];
  -- tür | başlık | kategori (1-10) | adet | bütçe (TL) | şehir | görünürlük
  talepler constant text[] := array[
    'uretim_talebi|Kurumsal logolu iş tulumu üretimi|1|3000|4500|Bursa|herkes',
    'uretim_talebi|Restoran için masif meşe yemek masası|2|120|9000|İstanbul|herkes',
    'uretim_talebi|Özel kalıplı plastik saklama kabı|3|20000|6000|Kocaeli|dogrulanmis',
    'uretim_talebi|CNC ile işlenmiş alüminyum bağlantı parçası|4|5000|7500|Kayseri|herkes',
    'uretim_talebi|Etiketli kuru kayısı paketleme hizmeti|5|10000|12000|Gaziantep|herkes',
    'uretim_talebi|Sokak aydınlatma armatürü üretimi|6|800|16000|Ankara|dogrulanmis',
    'uretim_talebi|Hakiki deri kadın çanta koleksiyonu|7|600|5400|İstanbul|herkes',
    'uretim_talebi|Otel için özel dokuma havlu seti|8|2500|8750|Denizli|herkes',
    'uretim_talebi|Markalı sıvı sabun dolum ve etiketleme|9|15000|4800|Gaziantep|herkes',
    'uretim_talebi|Prefabrik cephe paneli üretimi|10|400|22000|Konya|dogrulanmis',
    'uretim_talebi|Spor kulübü için baskılı forma ve şort|1|1500|3300|İzmir|herkes',
    'uretim_talebi|Okul sırası ve sandalye takımı|2|300|6900|Adana|herkes',
    'uretim_talebi|Geri dönüşümlü bez torba ve file|3|50000|4000|Manisa|herkes',
    'uretim_talebi|Paslanmaz çelik mutfak tezgâhı|4|60|7800|Ankara|dogrulanmis',
    'uretim_talebi|Organik pamuklu bebek zıbın seti|1|2000|5200|Denizli|herkes',
    'uretim_talebi|Alüminyum çerçeveli bahçe mobilyası|2|250|9500|Bursa|herkes',
    'uretim_talebi|Ahşap palet ve sevkiyat sandığı|10|1200|3600|Tekirdağ|herkes',
    'uretim_talebi|Kamu binası için LED aydınlatma seti|6|2000|14000|Kayseri|dogrulanmis',
    'toptan_alim|Ayçiçek yağı 5 L toptan alım|5|2400|28800|İstanbul|herkes',
    'toptan_alim|Makarna 500 g koli alımı|5|3000|12600|Ankara|herkes',
    'toptan_alim|İnşaat demiri 12 mm toptan alım|10|40000|80000|Kocaeli|dogrulanmis',
    'toptan_alim|Streç film ve koli bandı alımı|3|5000|4500|İzmir|herkes',
    'toptan_alim|Çamaşır suyu 4 L toptan alım|9|6000|7200|Konya|herkes',
    'toptan_alim|Baskısız penye tişört toptan alım|1|10000|15000|Bursa|herkes',
    'toptan_alim|Banyo havlusu 70x140 toptan alım|8|4000|13600|Gaziantep|herkes',
    'toptan_alim|Çelik burunlu iş ayakkabısı toptan|7|800|12000|Adana|dogrulanmis',
    'toptan_alim|LED panel 60x60 toptan alım|6|1500|11250|İstanbul|herkes',
    'toptan_alim|Seramik fayans 30x60 toptan alım|10|9000|19800|Manisa|herkes',
    'toptan_alim|Ofis sandalyesi toptan alım|2|250|5750|İzmir|herkes',
    'toptan_alim|Galvaniz sac levha alımı|4|7000|31500|Kocaeli|herkes'];

  v_kat uuid[];
  v_id uuid;
  v_sektor int;
  v_sehir text;
  v_ad text;
  v_telefon text;
  v_yonetici uuid;
  v_alicilar uuid[] := '{}';
  v_ureticiler uuid[] := '{}';
  v_toptancilar uuid[] := '{}';
  v_alan text[];
  v_gonderi uuid;
  v_stok uuid;
  v_adet int;
  v_butce bigint;
  v_taban bigint;
  i int;
  k int;
  t int;
  v_veren uuid;
  v_ix int;

begin
  -- Temizlik: önceki örnek hesaplar ve bağlı her şey.
  delete from auth.users where email like '%' || c_alan;

  -- Kategoriler
  for i in 1..10 loop
    insert into public.kategoriler (ad, slug, sira)
    values (kat_adlari[i], kat_slugs[i], i)
    on conflict (slug) do nothing;
  end loop;
  select array_agg(id order by sira) into v_kat from public.kategoriler;

  -- Hesap üretimi: (e-posta, ad soyad, rol) listesi
  -- Yönetici
  v_yonetici := md5('kullanici:yonetici:1')::uuid;
  -- Alıcılar (10), üreticiler (50), toptancılar (20), yönetici (1)
  for i in 1..81 loop
    if i <= 10 then
      v_alan := array['alici', lpad(i::text, 2, '0')];
      v_id := md5('kullanici:alici:' || i)::uuid;
    elsif i <= 60 then
      v_alan := array['uretici', lpad((i - 10)::text, 2, '0')];
      v_id := md5('kullanici:uretici:' || (i - 10))::uuid;
    elsif i <= 80 then
      v_alan := array['toptanci', lpad((i - 60)::text, 2, '0')];
      v_id := md5('kullanici:toptanci:' || (i - 60))::uuid;
    else
      v_alan := array['yonetici', '01'];
      v_id := v_yonetici;
    end if;

    v_ad := (array['Ahmet','Mehmet','Mustafa','Ayşe','Fatma','Emine','Hasan','Hüseyin','Zeynep','Elif',
                   'Murat','Ömer','Selin','Burak','Deniz','Gökhan','Esra','Kemal','Seda','Volkan'])[(i * 7) % 20 + 1]
         || ' ' || soyadlar[(i * 11) % 25 + 1];
    v_telefon := '+90 5' || (30 + i % 20)::text || ' ' || lpad(((i * 7919) % 1000)::text, 3, '0')
                 || ' ' || lpad(((i * 31) % 100)::text, 2, '0')
                 || ' ' || lpad(((i * 17) % 100)::text, 2, '0');

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
      case
        when v_alan[2] = '01' or (v_alan[1] = 'alici' and i = 1)
          then 'demo.' || v_alan[1] || c_alan
        else v_alan[1] || v_alan[2] || c_alan
      end,
      extensions.crypt(c_parola, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'ad_soyad', v_ad,
        'rol', case when v_alan[1] = 'yonetici' then null else v_alan[1] end),
      now() - make_interval(days => 90 - i), now(),
      '', '', '', ''
    );

    insert into auth.identities (id, user_id, provider_id, identity_data, provider,
                                 last_sign_in_at, created_at, updated_at)
    select gen_random_uuid(), u.id, u.id::text,
           jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
           'email', now(), now(), now()
    from auth.users u where u.id = v_id;

    update public.profiller set telefon = v_telefon where id = v_id;

    if v_alan[1] = 'alici' then v_alicilar := v_alicilar || v_id;
    elsif v_alan[1] = 'uretici' then v_ureticiler := v_ureticiler || v_id;
    elsif v_alan[1] = 'toptanci' then v_toptancilar := v_toptancilar || v_id;
    end if;
  end loop;

  -- Yönetici rolü arayüzden alınamaz; yalnızca burada, doğrudan verilir.
  insert into public.kullanici_rolleri (kullanici_id, rol) values (v_yonetici, 'yonetici');

  -- Üretici firmaları (50). Her 4. firma doğrulanmamıştır.
  for i in 1..50 loop
    v_id := v_ureticiler[i];
    v_sektor := i % 10;
    v_sehir := sehirler[(i * 5) % 12 + 1];
    insert into public.firmalar (
      sahip_id, ad, sehir, aciklama, yetenekler, kapora_orani,
      dogrulandi, dogrulanma, olusturulma
    ) values (
      v_id,
      soyadlar[((i - 1) * 7) % 25 + 1] || ' ' || sektor_sozcuk[v_sektor + 1] || ' San. ve Tic. Ltd. Şti.',
      v_sehir,
      uzmanliklar[v_sektor * 5 + (i - 1) / 10 + 1] || ' '
        || kat_adlari[v_sektor + 1] || ' alanında ' || (5 + i % 20)::text
        || ' yıllık deneyimle fason ve markalı üretim yapıyoruz. Kapasitemiz ayda '
        || ((1 + i % 9) * 2500)::text || ' adede kadardır.',
      array[yetenek_kume[i % 8 + 1], yetenek_kume[(i + 3) % 8 + 1], yetenek_kume[(i + 5) % 8 + 1]],
      (array[10, 30, 50])[i % 3 + 1],
      i % 4 <> 0,
      case when i % 4 <> 0 then now() - make_interval(days => 60 - i) end,
      now() - make_interval(days => 85 - i)
    );
  end loop;

  -- Toptancı firmaları (20). Her 3. firma doğrulanmamıştır.
  for i in 1..20 loop
    v_id := v_toptancilar[i];
    v_sektor := (i + 4) % 10;
    v_sehir := sehirler[(i * 7) % 12 + 1];
    insert into public.firmalar (
      sahip_id, ad, sehir, aciklama, yetenekler, kapora_orani,
      dogrulandi, dogrulanma, olusturulma
    ) values (
      v_id,
      soyadlar[(i * 4) % 25 + 1] || ' ' || sektor_sozcuk[v_sektor + 1]
        || case when i % 2 = 0 then ' Toptan Ticaret A.Ş.' else ' Pazarlama Ltd. Şti.' end,
      v_sehir,
      kat_adlari[v_sektor + 1] || ' ürünlerinde depodan hızlı sevkiyat. '
        || (500 + i * 120)::text || ' m² depo alanı.',
      array[yetenek_kume[(i + 1) % 8 + 1], 'Depodan sevkiyat'],
      (array[30, 10, 50])[i % 3 + 1],
      i % 3 <> 0,
      case when i % 3 <> 0 then now() - make_interval(days => 50 - i) end,
      now() - make_interval(days => 80 - i)
    );
  end loop;

  -- Doğrulama başvuruları: doğrulananlar onaylı, bir kısmı beklemede, biri reddedilmiş.
  insert into public.dogrulama_basvurulari (
    firma_id, basvuran_id, vergi_no, vergi_dairesi, levha_yolu, durum,
    ret_gerekcesi, inceleyen_id, karar_zamani, olusturulma
  )
  select f.id, f.sahip_id,
         (1000000000 + row_number() over (order by f.olusturulma) * 7654321)::text,
         f.sehir || ' Vergi Dairesi',
         f.sahip_id || '/ornek-vergi-levhasi.pdf',
         case
           when f.dogrulandi then 'onaylandi'
           when row_number() over (order by f.olusturulma) % 5 = 0 then 'reddedildi'
           else 'beklemede'
         end::public.basvuru_durumu,
         case when not f.dogrulandi and row_number() over (order by f.olusturulma) % 5 = 0
              then 'Vergi levhası okunaklı değil, lütfen yeniden yükleyin.' end,
         case when f.dogrulandi
                or row_number() over (order by f.olusturulma) % 5 = 0 then v_yonetici end,
         case when f.dogrulandi
                or row_number() over (order by f.olusturulma) % 5 = 0
              then coalesce(f.dogrulanma, now() - interval '10 days') end,
         f.olusturulma + interval '1 day'
  from public.firmalar f;

  -- Alıcı firmaları: talep kartında ad görünsün. Başvuruları olmasın diye
  -- başvurulardan sonra eklenir; doğrulanmamışlardır.
  for i in 1..10 loop
    insert into public.firmalar (sahip_id, ad, sehir) values (
      v_alicilar[i],
      soyadlar[(i * 6) % 25 + 1]
        || case when i % 2 = 0 then ' Mağazacılık A.Ş.' else ' Ticaret Ltd. Şti.' end,
      sehirler[(i * 5) % 12 + 1]);
  end loop;

  -- Stok ürünleri ve fiyat kademeleri: toptancı başına 3 ürün.
  for i in 1..20 loop
    v_id := v_toptancilar[i];
    v_sektor := (i + 4) % 10;
    for k in 1..3 loop
      v_ix := v_sektor * 3 + k;
      v_taban := 1500 + ((i * 37 + k * 211 + v_sektor * 97) % 9000);
      insert into public.stok_urunleri (sahip_id, kategori_id, ad, aciklama, birim, stok_adedi)
      values (
        v_id, v_kat[v_sektor + 1], urunler[v_ix],
        urunler[v_ix] || ' — fabrika çıkışlı, faturalı. Palet bazlı sevkiyat yapılır.',
        'adet', 500 + ((i * 131 + k * 71) % 20) * 250)
      returning id into v_stok;

      insert into public.fiyat_kademeleri (stok_urunu_id, en_az_adet, birim_fiyat_kurus) values
        (v_stok, 100,  v_taban),
        (v_stok, 500,  v_taban * 92 / 100),
        (v_stok, 2000, v_taban * 85 / 100);
    end loop;

    -- İlk 10 toptancı, ilk ürünü için stok ilanı da yayınlar.
    if i <= 10 then
      insert into public.gonderiler (
        sahip_id, tur, baslik, aciklama, kategori_id, adet, butce_kurus, sehir
      ) values (
        v_id, 'stok_ilani',
        urunler[v_sektor * 3 + 1] || ' stoktan satış',
        'Depoda hazır stok. Adet arttıkça birim fiyat düşer.',
        v_kat[v_sektor + 1], 500 + i * 100, null,
        sehirler[(i * 7) % 12 + 1]);
    end if;
  end loop;

  -- Talepler (30) ve parçaları
  for t in 1..30 loop
    v_alan := string_to_array(talepler[t], '|');
    v_id := v_alicilar[(t - 1) % 10 + 1];
    v_adet := v_alan[4]::int;
    v_butce := v_alan[5]::bigint * 100;
    insert into public.gonderiler (
      sahip_id, tur, baslik, aciklama, kategori_id, adet, butce_kurus, sehir,
      gorunurluk, son_tarih, olusturulma
    ) values (
      v_id, v_alan[1]::public.gonderi_turu, v_alan[2],
      case when v_alan[1] = 'uretim_talebi'
           then 'Teknik çizim ve ölçüler talep sonrası paylaşılır. Numune onayı sonrası seri üretim. Teslimat adresi: '
           else 'Faturalı ve sevkiyat dahil fiyat bekliyoruz. Teslimat adresi: ' end
        || v_alan[6] || '.',
      v_kat[v_alan[3]::int], v_adet, v_butce, v_alan[6],
      v_alan[7]::public.gorunurluk,
      current_date + (20 + t)::int,
      now() - make_interval(days => 30 - t, hours => t)
    ) returning id into v_gonderi;

    if v_alan[1] = 'uretim_talebi' then
      insert into public.gonderi_parcalari (gonderi_id, ad, aciklama, adet, sira) values
        (v_gonderi, 'Ana gövde', 'Ana malzemeden üretilecek asıl parça.', v_adet, 1),
        (v_gonderi, 'Aksesuar ve ambalaj', 'Etiket, bağlantı elemanı ve koli.', v_adet, 2);
    end if;

    -- Her talebe iki teklif: doğrulanmış üretici (üretim) ya da toptancı (toptan alım).
    for k in 1..2 loop
      if v_alan[1] = 'uretim_talebi' then
        v_ix := (t * 7 + k * 11) % 50 + 1;
        if v_ix % 4 = 0 then v_ix := v_ix % 50 + 1; end if;
        v_veren := v_ureticiler[v_ix];
      else
        v_ix := (t * 5 + k * 7) % 20 + 1;
        if v_ix % 3 = 0 then v_ix := v_ix % 20 + 1; end if;
        v_veren := v_toptancilar[v_ix];
      end if;

      insert into public.teklifler (
        gonderi_id, veren_id, birim_fiyat_kurus, en_az_adet, sure_gun, numune,
        numune_ucreti_kurus, kalip_maliyeti_kurus, not_metni, olusturulma
      ) values (
        v_gonderi, v_veren,
        greatest(1, v_butce / v_adet * (84 + k * 7 + t % 5) / 100),
        greatest(1, v_adet / 4),
        14 + (t * 3) % 30,
        v_alan[1] = 'uretim_talebi' and t % 3 = 0,
        case when v_alan[1] = 'uretim_talebi' and t % 6 = 0 then 25000 end,
        case when v_alan[1] = 'uretim_talebi' and t % 2 = 0 then 150000 else 0 end,
        'Teklifimiz KDV hariçtir. Ödeme: kapora ve teslimde bakiye.',
        now() - make_interval(days => 29 - t, hours => k)
      ) on conflict do nothing;
    end loop;
  end loop;

  -- Parçaları farklı atölyelerin işi olan talep: parça başına üretici önerisi için (Faz 12).
  insert into public.gonderiler (
    sahip_id, tur, baslik, aciklama, kategori_id, adet, sehir, son_tarih, olusturulma
  ) values (
    v_alicilar[1], 'uretim_talebi', 'Elektrikli yükselen masa',
    'Ofislerimiz için 140x70 cm, tek tuşla yüksekliği ayarlanan çalışma masası istiyoruz. '
      || 'Montaj bizde yapılacak, parçalar ayrı ayrı teslim edilebilir.',
    v_kat[2], 250, 'İstanbul', current_date + 60, now() - interval '20 minutes'
  ) returning id into v_gonderi;
  insert into public.gonderi_parcalari (gonderi_id, ad, aciklama, adet, sira) values
    (v_gonderi, 'İskelet', E'Malzeme: Çelik profil\nÜretim yöntemi: Lazer kesim ve kaynak', 250, 1),
    (v_gonderi, 'Tabla', E'Malzeme: MDF\nÜretim yöntemi: CNC kesim ve kenar bantlama', 250, 2),
    (v_gonderi, 'Elektronik kontrol ve motor', E'Malzeme: Motor, sürücü kartı ve kumanda\nÜretim yöntemi: Elektronik montaj', 250, 3),
    (v_gonderi, 'Ayak pabucu', E'Malzeme: Plastik\nÜretim yöntemi: Enjeksiyon kalıplama', 1000, 4);
end
$seed$;
