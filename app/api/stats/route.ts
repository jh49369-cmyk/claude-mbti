/** GET /api/stats: 유형 분포 (PRD F-01, F-13, F-14, 7.6). 5분 캐시. */
import { STATS_CACHE_SECONDS } from "@/lib/constants";
import { getResultsRepo } from "@/server/results-repo";
import { getStats } from "@/server/stats";

export async function GET(): Promise<Response> {
  try {
    const stats = await getStats();
    if (!stats) return Response.json({ error: "unavailable" }, { status: 503 });
    const cacheControl =
      getResultsRepo()?.kind === "supabase"
        ? `public, s-maxage=${STATS_CACHE_SECONDS}, stale-while-revalidate=60`
        : "no-store"; // 개발용 메모리 저장소는 바로바로 보이게
    return Response.json(stats, { headers: { "Cache-Control": cacheControl } });
  } catch (cause) {
    console.error("통계 집계 실패", cause);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
