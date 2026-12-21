import type { MetadataRoute } from "next";
import { ACIK_SAYFALAR, siteAdresi } from "@/lib/site";

/** Yalnızca oturum istemeyen sabit sayfalar; ilan ve firma sayfaları görünürlüğe bağlıdır. */
export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteAdresi();
  return ACIK_SAYFALAR.map(({ yol, siklik }) => ({
    url: new URL(yol, site).href,
    changeFrequency: siklik,
    priority: yol === "/" ? 1 : 0.5,
  }));
}
