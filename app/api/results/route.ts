/**
 * POST /api/results: 익명 결과 기록 (PRD F-12, 7.6).
 * 브라우저가 보낸 유형은 믿지 않고 답 12개로 다시 계산한다.
 */
import { QUESTION_VERSION } from "@/lib/content";
import { formatScoreParam } from "@/lib/score-param";
import { scoreAnswers } from "@/lib/scoring";
import { answersToString, parseResultInput } from "@/lib/validate";
import { getResultsRepo } from "@/server/results-repo";

function error(code: string, status: number): Response {
  return Response.json({ error: code }, { status });
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error("invalid_body", 400);
  }

  const parsed = parseResultInput(body);
  if (!parsed.ok) return error(parsed.error, 400);
  const { anonId, answers, version } = parsed.value;
  if (version !== QUESTION_VERSION) return error("version_mismatch", 409);

  const { type, scores } = scoreAnswers(answers);
  const repo = getResultsRepo();
  if (!repo) return error("unavailable", 503);

  try {
    await repo.record({ anonId, type, scores, answers: answersToString(answers), version });
  } catch (cause) {
    console.error("결과 기록 실패", cause);
    return error("unavailable", 503);
  }
  return Response.json({ type, s: formatScoreParam(scores) });
}
