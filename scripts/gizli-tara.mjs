// Depoda ve git geçmişinde gizli anahtar arar. Bulursa dosyayı (ya da commit'i) ve
// kuralın adını yazar, değeri yazmaz; çıkış kodu 1 olur.
//
//   node scripts/gizli-tara.mjs                 izlenen dosyalar ve bütün geçmiş
//   node scripts/gizli-tara.mjs --yalniz-agac   yalnızca izlenen dosyalar (CI, sığ klon)
//
// Yerel Supabase'in herkesçe bilinen deneme anahtarları ve .env.example'daki boş adlar
// eşleşmez: kurallar gerçek değer biçimini arar.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const KURALLAR = [
  ["Supabase gizli anahtarı", /sb_secret_[A-Za-z0-9_-]{20,}/],
  ["Venice API anahtarı", /VENICE[_-](?:INFERENCE|ADMIN)[_-]KEY[_-][A-Za-z0-9_-]{16,}/],
  ["Anthropic API anahtarı", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["OpenAI biçimli anahtar", /\bsk-(?:proj-)?[A-Za-z0-9]{32,}/],
  ["Özel anahtar dosyası", /-----BEGIN (?:RSA |EC |OPENSSH |)PRIVATE KEY-----/],
  ["AWS erişim anahtarı", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub belirteci", /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ["Vercel belirteci", /\bVERCEL_TOKEN\s*=\s*\S{10,}/],
  // Supabase'in eski JWT anahtarı "service_role" içerir; yerel deneme anahtarı aşağıda ayrılır.
  ["Supabase service_role JWT", /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]*c2VydmljZV9yb2xl[A-Za-z0-9_-]*\.[A-Za-z0-9_-]{20,}/],
  ["Dolu ortam satırı", /^(?:SUPABASE_SECRET_KEY|VENICE_API_KEY|ANTHROPIC_API_KEY)=\S+/m],
];

/** Yerel Supabase CLI'ın herkese açık deneme JWT'si (iss: supabase-demo) gizli sayılmaz. */
const yerelDeneme = (metin) => metin.includes("eyJpc3MiOiJzdXBhYmFzZS1kZW1vIi");

const git = (...arg) => execFileSync("git", arg, { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });
const bulgular = [];

function tara(kaynak, metin) {
  for (const [ad, kural] of KURALLAR) {
    const eslesme = metin.match(kural);
    if (eslesme && !yerelDeneme(eslesme[0])) bulgular.push(`${kaynak}: ${ad}`);
  }
}

// 1) Bugünkü izlenen dosyalar (bu betik kendi kurallarını içerdiği için atlanır).
for (const dosya of git("ls-files", "-z").split("\0").filter(Boolean)) {
  if (dosya === "scripts/gizli-tara.mjs" || /\.(png|jpe?g|gif|ico|webp|woff2?|ttf|onnx)$/i.test(dosya)) continue;
  try {
    tara(dosya, readFileSync(dosya, "utf8"));
  } catch {
    // Silinmiş ama henüz kaydedilmemiş dosya: geçmiş taramasında görülür.
  }
}

// 2) Geçmişteki her ekleme (silinmiş dosyalar dahil).
const agacYalniz = process.argv.includes("--yalniz-agac");
if (!agacYalniz) {
  let commit = "";
  const kayit = git("log", "--all", "-p", "--no-color", "--format=@@COMMIT %h", "--", ".", ":!scripts/gizli-tara.mjs");
  for (const satir of kayit.split("\n")) {
    if (satir.startsWith("@@COMMIT ")) commit = satir.slice(9);
    else if (satir.startsWith("+") && !satir.startsWith("+++")) tara(`commit ${commit}`, satir.slice(1));
  }
}

const tekil = [...new Set(bulgular)];
if (tekil.length > 0) {
  console.error(`Gizli anahtar olabilecek ${tekil.length} bulgu:\n${tekil.map((b) => `  - ${b}`).join("\n")}`);
  process.exit(1);
}
console.log(
  agacYalniz
    ? "İzlenen dosyalarda gizli anahtar bulunmadı."
    : `İzlenen dosyalarda ve ${git("rev-list", "--all", "--count").trim()} commit'lik geçmişte gizli anahtar bulunmadı.`,
);
