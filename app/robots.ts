/** robots.txt (PRD F-15) */
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// 빌드 때 한 번 만든다. GitHub Pages 정적 빌드(output: export)는 이 표시가 있어야 한다
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/test"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
