/**
 * 결과 페이지 보기 방식 (PRD F-11): 내 결과 / 친구 결과 / 둘러보기.
 * 주소의 s와 이 기기의 마지막 결과를 비교한다. 결과 페이지는 정적 생성이라 브라우저에서만 판단할 수 있다.
 */
import { useSearchParams } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { formatScoreParam, parseScoreParam } from "@/lib/score-param";
import type { Scores, TypeCode } from "@/lib/types";
import { useLastResult, type LastResult } from "@/client/storage";

export type ResultMode = "own" | "friend" | "browse";

export type ResultModeState = {
  /** 아직 판단 전(하이드레이션 중)이면 null */
  mode: ResultMode | null;
  /** 올바른 s일 때만 값이 있다 (F-08) */
  scores: Scores | null;
  s: string | null;
  lastResult: LastResult | null;
};

const noop = () => () => {};

export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

export function useResultMode(type: TypeCode): ResultModeState {
  const params = useSearchParams();
  const raw = params.get("s");
  const scores = useMemo(() => parseScoreParam(raw, type), [raw, type]);
  const s = scores ? formatScoreParam(scores) : null;
  const lastResult = useLastResult();
  const hydrated = useHydrated();

  let mode: ResultMode | null;
  if (!s) mode = "browse";
  else if (!hydrated) mode = null;
  else mode = lastResult?.type === type && lastResult.s === s ? "own" : "friend";

  return { mode, scores, s, lastResult };
}
