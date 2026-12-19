/** robots.txt (PRD F-15) */
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/test"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
