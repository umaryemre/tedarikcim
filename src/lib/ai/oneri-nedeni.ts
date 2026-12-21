/** Önerinin nedenini tek cümleyle yazan saf işlevler. Yalnızca verilen metni aktarır. */

export type Kaynak = "tanitim" | "yetenek" | "urun";

const EN_UZUN = 140;

function alinti(metin: string): string {
  const tek = metin.replace(/\s+/g, " ").trim().replace(/[.!]+$/, "");
  return `“${tek.length > EN_UZUN ? `${tek.slice(0, EN_UZUN - 1).trimEnd()}…` : tek}”`;
}

/** Alıcıya: bu firma neden önerildi? Metin firmanın herkese açık bilgisidir. */
export function firmaNedeni(kaynak: string, eslesen: string): string {
  if (kaynak === "urun") return `Kataloğunda ${alinti(eslesen)} var.`;
  if (kaynak === "yetenek") return `Yetenekleri arasında ${alinti(eslesen)} var.`;
  return `Tanıtımında ${alinti(eslesen)} yazıyor.`;
}

const BENIM: Record<Kaynak, string> = {
  urun: "Kataloğunuzdaki",
  yetenek: "Profilinizdeki yetenek",
  tanitim: "Tanıtımınızdaki",
};

/** Üreticiye ve toptancıya: bu talep neden önerildi? `benim` kullanıcının kendi metnidir. */
export function talepNedeni(kaynak: string, benim: string, parcaAdi: string | null): string {
  const bas = `${BENIM[kaynak as Kaynak] ?? BENIM.tanitim} ${alinti(benim)}`;
  return parcaAdi
    ? `${bas}, talebin ${alinti(parcaAdi)} parçasına yakın.`
    : `${bas} bu talebe yakın.`;
}
