/**
 * Sitenin tek adresi: `www.` ile gelen istek çıplak alan adına (ya da site adresi `www.`
 * ile tanımlıysa tersine), aynı alan adına `http` ile gelen istek `https`'e yönlenir.
 * Saf işlevdir; `src/proxy.ts` her istekte çağırır.
 *
 * Yalnızca `NEXT_PUBLIC_SITE_URL` https ise çalışır: yerelde ve önizleme adreslerinde
 * (ör. `*.vercel.app`) hiçbir şey yapmaz. Vercel http'yi zaten https'e çevirir; bu,
 * başka barındırmada da aynı davranışı garanti eder.
 */
export function kanonikAdres(
  istek: { yol: string; sorgu: string; host: string | null; protokol: string | null },
  siteAdresi: string | undefined,
): URL | null {
  if (!siteAdresi?.trim() || !istek.host) return null;
  let site: URL;
  try {
    site = new URL(siteAdresi.trim());
  } catch {
    return null;
  }
  if (site.protocol !== "https:") return null;

  const host = istek.host.toLowerCase();
  const ikiz = site.host.startsWith("www.") ? site.host.slice(4) : `www.${site.host}`;
  const httpIle = istek.protokol?.split(",")[0]?.trim() === "http";
  if (host !== ikiz && !(host === site.host && httpIle)) return null;

  const hedef = new URL(site.origin);
  hedef.pathname = istek.yol;
  hedef.search = istek.sorgu;
  return hedef;
}
