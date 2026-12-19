/**
 * 결과 주소의 점수 표기 s 만들기·읽기 (PRD F-06, 7.6). 예: ENFP → "4,-2,-5,-1".
 * 잘못된 값은 오류를 던지지 않고 null을 돌려서, 화면이 둘러보기 방식으로 떨어지게 한다 (F-08, 4.4).
 */
import { MAX_AXIS_SCORE, letterFor } from "@/lib/scoring";
import { AXES, type Scores, type TypeCode } from "@/lib/types";

const INTEGER = /^-?\d+$/;

export function formatScoreParam(scores: Scores): string {
  return scores.join(",");
}

export function parseScoreParam(raw: string | null | undefined, type: TypeCode): Scores | null {
  if (!raw) return null;
  const parts = raw.split(",");
  if (parts.length !== AXES.length) return null;

  const values: number[] = [];
  for (const [i, part] of parts.entries()) {
    const axis = AXES[i];
    if (axis === undefined || !INTEGER.test(part)) return null;
    const value = Number(part);
    if (value < -MAX_AXIS_SCORE || value > MAX_AXIS_SCORE) return null;
    // 점수가 가리키는 글자가 주소의 유형과 같아야 한다
    if (letterFor(axis, value) !== type[i]) return null;
    values.push(value === 0 ? 0 : value); // "-0"을 0으로
  }

  const [ei, sn, tf, jp] = values;
  if (ei === undefined || sn === undefined || tf === undefined || jp === undefined) return null;
  return [ei, sn, tf, jp];
}
