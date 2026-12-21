import type { MetadataRoute } from "next";
import { GIZLI_YOLLAR, siteAdresi } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const site = siteAdresi();
  return {
    rules: { userAgent: "*", allow: "/", disallow: GIZLI_YOLLAR },
    sitemap: new URL("/sitemap.xml", site).href,
    host: site.origin,
  };
}
