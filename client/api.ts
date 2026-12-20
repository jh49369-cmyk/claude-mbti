/**
 * 브라우저에서 부르는 API: 결과 기록(F-12)과 통계(F-13, F-14).
 * GitHub Pages 정적 빌드(STATIC_SITE)는 서버 API가 없어서 client/supabase-rest.ts로 Supabase를 직접 부른다.
 * 그 파일은 정적 빌드에서만 필요하므로 그때 불러온다.
 */
import { useCallback, useEffect, useState } from "react";
import { RECORD_RETRY_DELAY_MS } from "@/lib/constants";
import { STATIC_SITE } from "@/lib/site";
import { parseStatsPayload, type StatsPayload } from "@/lib/stats";

function postResult(body: unknown): Promise<Response> {
  if (STATIC_SITE) {
    return import("@/client/supabase-rest").then(({ recordViaSupabase }) =>
      recordViaSupabase(body),
    );
  }
  return fetch("/api/results", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/**
 * 결과를 기록한다. 실패하면 2초 뒤 한 번 더 보내고, 그래도 안 되면 조용히 포기한다.
 * 결과 화면은 이 결과와 상관없이 보여 준다 (F-12).
 */
export async function recordResult(body: {
  anonId: string;
  answers: string;
  version: number;
}): Promise<boolean> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await postResult(body);
      if (response.ok) return true;
      // 형식 오류나 문항 버전 불일치는 다시 보내도 같다
      if (response.status === 400 || response.status === 409) return false;
    } catch {
      // 네트워크 오류: 아래에서 다시 시도
    }
    if (attempt === 0) await sleep(RECORD_RETRY_DELAY_MS);
  }
  return false;
}

export type StatsState =
  { status: "loading" } | { status: "error" } | { status: "ok"; stats: StatsPayload };

async function fetchStats(): Promise<StatsState> {
  try {
    if (STATIC_SITE) {
      const { fetchStatsViaSupabase } = await import("@/client/supabase-rest");
      const stats = await fetchStatsViaSupabase(new Date());
      return stats ? { status: "ok", stats } : { status: "error" };
    }
    const response = await fetch("/api/stats");
    if (!response.ok) return { status: "error" };
    const stats = parseStatsPayload(await response.json());
    return stats ? { status: "ok", stats } : { status: "error" };
  } catch {
    return { status: "error" };
  }
}

export function useStats(): { state: StatsState; retry: () => void } {
  const [state, setState] = useState<StatsState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchStats().then((next) => {
      if (active) setState(next);
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  return { state, retry };
}
