import "server-only";
/**
 * 유형 분포 집계 (PRD F-13). DB 집계 결과를 5분 동안 서버 메모리에 둔다.
 * 메모리 저장소(개발)는 바로바로 보이도록 캐시하지 않는다.
 */
import { STATS_CACHE_SECONDS } from "@/lib/constants";
import { buildStatsPayload, type StatsPayload } from "@/lib/stats";
import { getResultsRepo } from "@/server/results-repo";

let cached: { payload: StatsPayload; at: number } | null = null;

/** 저장소가 없으면 null (→ 503) */
export async function getStats(now = Date.now()): Promise<StatsPayload | null> {
  const repo = getResultsRepo();
  if (!repo) return null;
  const ttlMs = repo.kind === "supabase" ? STATS_CACHE_SECONDS * 1000 : 0;
  if (cached && now - cached.at < ttlMs) return cached.payload;
  const payload = buildStatsPayload(await repo.countByType(), new Date(now));
  cached = { payload, at: now };
  return payload;
}
