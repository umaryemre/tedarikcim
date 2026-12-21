// Canlı veritabanına yüklenecek örnek veriyi `supabase/seed.sql` dosyasından üretir.
//
//   npm run canli:ornek-veri            # .canli/ornek-veri.sql dosyasını yazar
//   psql "$CANLI_VERITABANI" -v ON_ERROR_STOP=1 -v ornek_parola="$ORNEK_PAROLA" \
//     -f .canli/ornek-veri.sql
//
// Yerel seed'den farkları:
//   - deneme yöneticisi açılmaz (yönetici canlıda gerçek hesapla, elle atanır);
//   - parola dosyada yazmaz: psql değişkeninden gelir, en az 12 karakter olmalı ve
//     yereldeki ortak deneme parolası olamaz;
//   - bütün örnek firmaların adının sonuna "(Örnek)" eklenir.
// Çıktıda parola yoktur, yine de .canli/ klasörü depoya girmez.
// Ayrıntı: docs/YAYIN.md → "Örnek veri".
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const YEREL_PAROLA = "Deneme1234!";
export const ORNEK_EKI = " (Örnek)";

const BASLIK = `-- CANLI ÖRNEK VERİ. \`npm run canli:ornek-veri\` supabase/seed.sql dosyasından üretir;
-- elle düzenlenmez. Deneme yöneticisi yoktur, parola dosyada yazmaz, firma adları
-- "(Örnek)" ile biter. Tekrar çalıştırılabilir: yalnızca …@ornek.tedarikcim.test
-- hesaplarını ve onlara bağlı kayıtları silip yeniden kurar.
--
-- Çalıştırma (Supabase SQL Editor'de çalışmaz; psql değişkeni ister):
--   psql "$CANLI_VERITABANI" -v ON_ERROR_STOP=1 -v ornek_parola="$ORNEK_PAROLA" -f .canli/ornek-veri.sql
\\set ON_ERROR_STOP on
select set_config('tedarikcim.ornek_parola', :'ornek_parola', false);

`;

const PAROLA_DENETIMI = `begin
  if c_parola is null or length(c_parola) < 12 or c_parola = '${YEREL_PAROLA}' then
    raise exception 'Örnek hesap parolası en az 12 karakter olmalı ve yereldeki deneme parolası olamaz.';
  end if;
`;

const ORNEK_ADLARI = `  -- Canlıda örnek olduğu belli olsun.
  update public.firmalar set ad = ad || '${ORNEK_EKI}'
  where sahip_id in (select id from auth.users where email like '%' || c_alan)
    and ad not like '%${ORNEK_EKI}';
end
$seed$;`;

/** Her değişiklik kaynakta tam bir kez bulunmalıdır; seed değişirse betik hata verir. */
const DEGISIKLIKLER = [
  [`c_parola constant text := '${YEREL_PAROLA}';`, "c_parola constant text := current_setting('tedarikcim.ornek_parola', true);"],
  ["\nbegin\n", `\n${PAROLA_DENETIMI}`],
  ["for i in 1..81 loop", "for i in 1..80 loop"],
  [
    "insert into public.kullanici_rolleri (kullanici_id, rol) values (v_yonetici, 'yonetici');",
    "-- Canlıda deneme yöneticisi yoktur; başvuru kararları yöneticisiz görünür.",
  ],
  ["then v_yonetici end,", "then null::uuid end,"],
  ["end\n$seed$;", ORNEK_ADLARI],
];

function birKez(metin, aranan) {
  const ilk = metin.indexOf(aranan);
  if (ilk === -1 || metin.indexOf(aranan, ilk + 1) !== -1) {
    throw new Error(`seed.sql beklenen biçimde değil; şu metin tam bir kez bulunmalı: ${JSON.stringify(aranan)}`);
  }
  return ilk;
}

/** seed.sql metninden canlı örnek veri metnini üretir (saf). */
export function canliOrnekVerisi(seed) {
  // Baştaki açıklama (yerel parolayı ve deneme yöneticisini anlatır) atılır.
  let govde = seed.slice(birKez(seed, "do $seed$"));
  for (const [eski, yeni] of DEGISIKLIKLER) {
    const yer = birKez(govde, eski);
    govde = govde.slice(0, yer) + yeni + govde.slice(yer + eski.length);
  }
  return BASLIK + govde + "\n";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const kok = join(dirname(fileURLToPath(import.meta.url)), "..");
  const cikti = join(kok, ".canli", "ornek-veri.sql");
  mkdirSync(dirname(cikti), { recursive: true });
  writeFileSync(cikti, canliOrnekVerisi(readFileSync(join(kok, "supabase", "seed.sql"), "utf8")));
  console.log('Yazıldı: .canli/ornek-veri.sql\nYükleme: docs/YAYIN.md → "Örnek veri"');
}
