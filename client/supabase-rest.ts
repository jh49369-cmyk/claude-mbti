/**
 * GitHub Pages 테스트 배포(정적 빌드)용 결과 기록(F-12)과 통계(F-13, F-14).
 * 정적 빌드에는 서버 API가 없어서, 브라우저가 공개용(publishable) 키로 Supabase 함수(RPC)를 직접 부른다.
 * 이 키로 함수를 부를 수 있게 하는 SQL은 supabase/pages-test/anon-access.sql이고, 테스트용 프로젝트에만 쓴다.
 * 서버를 거치지 않으므로 누구나 함수를 직접 불러 가짜 결과를 넣을 수 있다 (테스트 배포라 받아들인 위험).
 * client/api.ts가 STATIC_SITE일 때만 불러온다.
 */
import { scoreAnswers } from "@/lib/scoring";
import { buildStatsPayload, countsFromRows, type StatsPayload } from "@/lib/stats";
import { answersToString, parseResultInput } from "@/lib/validate";

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

function rpc(name: string, args: Record<string, unknown>): Promise<Response> {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    // 설정이 없으면 운영 서버의 503과 같게 다룬다 (화면은 "통계를 불러오지 못했어요")
    return Promise.resolve(new Response(null, { status: 503 }));
  }
  const headers: Record<string, string> = {
    apikey: SUPABASE_KEY,
    "Content-Type": "application/json",
  };
  // 예전 형식 키(anon, JWT)는 Authorization에도 넣는다. 새 형식(sb_publishable_…)은 apikey만 쓴다
  if (SUPABASE_KEY.startsWith("eyJ")) headers.Authorization = `Bearer ${SUPABASE_KEY}`;
  return fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers,
    body: JSON.stringify(args),
  });
}

/**
 * POST /api/results와 같은 일: 입력을 검사하고, 브라우저가 보낸 유형 대신 답 12개로 다시 판정해 기록한다.
 * 잘못된 입력은 400 응답을 돌려줘서 client/api.ts가 다시 보내지 않게 한다.
 */
export async function recordViaSupabase(body: unknown): Promise<Response> {
  const parsed = parseResultInput(body);
  if (!parsed.ok) return new Response(null, { status: 400 });
  const { anonId, answers, version } = parsed.value;
  const { type, scores } = scoreAnswers(answers);
  return rpc("record_result", {
    p_anon_id: anonId,
    p_type: type,
    p_score_ei: scores[0],
    p_score_sn: scores[1],
    p_score_tf: scores[2],
    p_score_jp: scores[3],
    p_answers: answersToString(answers),
    p_version: version,
  });
}

/** GET /api/stats와 같은 응답을 만든다. 실패하면 null. 서버처럼 5분 캐시는 하지 않는다 */
export async function fetchStatsViaSupabase(now: Date): Promise<StatsPayload | null> {
  const response = await rpc("type_counts", {});
  if (!response.ok) return null;
  return buildStatsPayload(countsFromRows(await response.json()), now);
}
