/**
 * 답 → 점수 → 유형 판정 (PRD F-06). 브라우저와 서버가 이 파일 하나를 같이 쓴다.
 * 서버는 브라우저가 보낸 유형을 믿지 않고 이 함수로 다시 계산한다 (F-12).
 */
import { QUESTIONS, SCALE, type Question, type ScaleOption } from "@/lib/content";
import {
  AXES,
  isTypeCode,
  type AnswerValue,
  type Axis,
  type Letter,
  type Scores,
  type TypeCode,
} from "@/lib/types";

export const FIRST_LETTER: Record<Axis, Letter> = { EI: "E", SN: "S", TF: "T", JP: "J" };
export const SECOND_LETTER: Record<Axis, Letter> = { EI: "I", SN: "N", TF: "F", JP: "P" };

/** 한 축이 가장 크게 기울 수 있는 점수: 문항 3개 × 최대 2점 (F-06). 콘텐츠 검사가 문항 수를 확인한다. */
export const MAX_AXIS_SCORE = 6;

export type ScoreResult = {
  type: TypeCode;
  scores: Scores;
  /** "보통이에요"를 고른 수 (F-08) */
  neutralCount: number;
};

/**
 * answers[n - 1]은 order = n인 문항의 답이다.
 * 키가 뒤 글자인 문항은 부호를 뒤집어서, 모든 점수가 "앞 글자 쪽으로 기운 정도"가 되게 한다.
 */
export function scoreAnswers(
  answers: readonly AnswerValue[],
  questions: readonly Question[] = QUESTIONS,
  scale: readonly ScaleOption[] = SCALE,
): ScoreResult {
  if (answers.length !== questions.length) {
    throw new Error(`답 개수(${answers.length})가 문항 수(${questions.length})와 다릅니다`);
  }
  const pointsByValue = new Map(scale.map((o) => [o.value, o.points]));
  const sums = [0, 0, 0, 0];
  let neutralCount = 0;

  for (const question of questions) {
    const value = answers[question.order - 1];
    const points = value === undefined ? undefined : pointsByValue.get(value);
    if (points === undefined) throw new Error(`${question.order}번 문항의 답이 올바르지 않습니다`);
    if (points === 0) neutralCount += 1;
    const axisIndex = AXES.indexOf(question.axis);
    const signed = question.keyed === FIRST_LETTER[question.axis] ? points : -points;
    sums[axisIndex] = (sums[axisIndex] ?? 0) + signed;
  }

  const scores: Scores = [sums[0] ?? 0, sums[1] ?? 0, sums[2] ?? 0, sums[3] ?? 0];
  return { type: typeFromScores(scores), scores, neutralCount };
}

/** +1 이상이면 앞 글자, 0 이하(동점 포함)면 뒤 글자 (F-06). */
export function letterFor(axis: Axis, score: number): Letter {
  return score >= 1 ? FIRST_LETTER[axis] : SECOND_LETTER[axis];
}

export function typeFromScores(scores: Scores): TypeCode {
  const code = AXES.map((axis, i) => letterFor(axis, scores[i] ?? 0)).join("");
  if (!isTypeCode(code)) throw new Error(`만들 수 없는 유형입니다: ${code}`);
  return code;
}

/** 우세한 쪽 비율 = 50 + |점수| × 50 ÷ 6, 반올림 → 50·58·67·75·83·92·100 (F-06). */
export function dominantPercent(score: number): number {
  return Math.round(50 + (Math.abs(score) * 50) / MAX_AXIS_SCORE);
}
