/** sitemap.xml (PRD F-15): 시작, 통계, 안내, 결과 16개 = 19개 */
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { TYPE_CODES } from "@/lib/types";

// 빌드 때 한 번 만든다. GitHub Pages 정적 빌드(output: export)는 이 표시가 있어야 한다
export const dynamic = "force-static";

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
