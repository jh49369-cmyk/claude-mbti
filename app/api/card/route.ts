/** GET /api/card?type=ENFP&s=4,-2,-5,-1: 결과 카드 PNG 1080×1350 (PRD F-09, 5.4). 1년 캐시. */
import { parseScoreParam } from "@/lib/score-param";
import { isTypeCode } from "@/lib/types";
import { renderCard } from "@/server/card/images";

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "";
  if (!isTypeCode(type)) return Response.json({ error: "invalid_type" }, { status: 400 });

  // s가 없으면 성향 막대 없는 카드(둘러보기), 있는데 틀리면 400
  const rawS = searchParams.get("s");
  const scores = rawS === null ? null : parseScoreParam(rawS, type);
  if (rawS !== null && !scores) return Response.json({ error: "invalid_s" }, { status: 400 });

  try {
    return await renderCard(type, scores);
  } catch (cause) {
    console.error("카드 이미지 생성 실패", cause);
    return Response.json({ error: "render_failed" }, { status: 500 });
  }
}
