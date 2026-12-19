/** sitemap.xml (PRD F-15): 시작, 통계, 안내, 결과 16개 = 19개 */
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { TYPE_CODES } from "@/lib/types";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/stats`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.3 },
    ...TYPE_CODES.map((type) => ({
      url: `${base}/result/${type}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
