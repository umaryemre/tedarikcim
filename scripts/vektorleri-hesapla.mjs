// Vektörü olmayan bütün arama kayıtlarını hesaplar: `npm run ai:vektor`.
// Yerelde adresi `supabase status` çıktısından alır. Başka bir veritabanı için
// SUPABASE_URL ve SUPABASE_SECRET_KEY ortam değişkenleri birlikte verilir.
import { createClient } from "@supabase/supabase-js";
import { bekleyenleriIsle, veniceAnahtari, veniceVektorlestirici } from "./venice-vektor.mjs";
import { yerelSupabase } from "./yerel-supabase.mjs";

const vektorlestir = veniceVektorlestirici(veniceAnahtari());
const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
const [adres, anahtar] =
  SUPABASE_URL && SUPABASE_SECRET_KEY
    ? [SUPABASE_URL, SUPABASE_SECRET_KEY]
    : (({ API_URL, SECRET_KEY }) => [API_URL, SECRET_KEY])(yerelSupabase());

const istemci = createClient(adres, anahtar, { auth: { persistSession: false } });
const baslangic = Date.now();
const sayi = await bekleyenleriIsle(istemci, vektorlestir, { sure: 60 * 60 * 1000 });
console.log(`${sayi} vektör hesaplandı (${((Date.now() - baslangic) / 1000).toFixed(1)} sn).`);
