#!/bin/bash
# Örnek veriyi bağlı canlı Supabase projesine yükler. Parolayı ekranda göstermeden
# sorar; komut satırına, geçmişe ya da kalıcı dosyaya yazmaz.
#
#   npx supabase login && npx supabase link --project-ref <proje-kimliği>
#   npm run canli:ornek-yukle              # canlı proje
#   npm run canli:ornek-yukle -- --yerel   # yerel veritabanında deneme
#
# Tekrar çalıştırılabilir: yalnızca örnek hesapları ve kayıtlarını yeniden kurar.
set -euo pipefail
cd "$(dirname "$0")/.."

hedef="--remote"
[ "${1:-}" = "--yerel" ] && hedef="--local"

node scripts/canli-ornek-veri.mjs >/dev/null
read -rsp "Örnek hesapların parolası (en az 12 karakter): " parola; echo
read -rsp "Aynı parola bir kez daha: " tekrar; echo
if [ "$parola" != "$tekrar" ]; then echo "Parolalar aynı değil; hiçbir şey yüklenmedi."; exit 1; fi
if [ "${#parola}" -lt 12 ]; then echo "Parola en az 12 karakter olmalı; hiçbir şey yüklenmedi."; exit 1; fi

umask 077
gecici="$(mktemp .canli/yukleme.XXXXXX)"
trap 'rm -f "$gecici"' EXIT
# Komut satırı aracı tek deyim kabul eder: psql'e özgü iki satır çıkar, parola yerine konur.
printf '%s' "$parola" | node -e '
  const { readFileSync, writeFileSync } = require("node:fs");
  const parola = readFileSync(0, "utf8");
  const okuma = "current_setting(\u0027tedarikcim.ornek_parola\u0027, true)";
  const sql = readFileSync(".canli/ornek-veri.sql", "utf8").replace(/^\\set .*\n|^select set_config\(.*\n/gm, "");
  if (sql.split(okuma).length !== 2 || parola.includes("$")) {
    console.error(parola.includes("$") ? "Parolada $ işareti kullanılamaz." : "Örnek veri dosyası beklenen biçimde değil.");
    process.exit(1);
  }
  writeFileSync(process.argv[1], sql.split(okuma).join("\u0027" + parola.replaceAll("\u0027", "\u0027\u0027") + "\u0027"));
' "$gecici"

if npx supabase db query "$hedef" --yes -f "$gecici" </dev/null >"$gecici.log" 2>&1; then
  rm -f "$gecici.log"; echo "Örnek veri yüklendi."
else
  grep -iE "error|unexpected" "$gecici.log" | grep -v "set_config" | cut -c1-300 || true
  rm -f "$gecici.log"; echo "Yüklenemedi; veritabanı değişmedi."; exit 1
fi
