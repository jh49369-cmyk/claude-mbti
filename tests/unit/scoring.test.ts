import { describe, expect, it } from "vitest";
import { QUESTIONS, SCALE } from "@/lib/content";
import { dominantPercent, scoreAnswers, typeFromScores } from "@/lib/scoring";
import { AXES, TYPE_CODES, type AnswerValue } from "@/lib/types";
import { seededRandom } from "./helpers";

const VALUES: AnswerValue[] = [1, 2, 3, 4, 5];
const POINTS = new Map(SCALE.map((o) => [o.value, o.points]));
const NEUTRAL: AnswerValue = 3;
const FIRST = "ESTJ"; // AXES 순서의 앞 글자
const SECOND = "INFP";

function neutralAnswers(): AnswerValue[] {
  return Array.from({ length: QUESTIONS.length }, () => NEUTRAL);
}

// ---- 축별 전수 검사 (F-06 완료 조건: 축마다 5³ = 125개)
describe.each(AXES.map((axis, index) => ({ axis, index })))("$axis 축", ({ axis, index }) => {
  const axisQuestions = QUESTIONS.filter((q) => q.axis === axis);

  it("has three questions", () => {
    expect(axisQuestions).toHaveLength(3);
  });

  it("decides the letter by the signed sum for all 125 combinations", () => {
    let checked = 0;
    for (const a of VALUES) {
      for (const b of VALUES) {
        for (const c of VALUES) {
          const picked = [a, b, c];
          const answers = neutralAnswers();
          axisQuestions.forEach((q, i) => {
            answers[q.order - 1] = picked[i]!;
          });
          const expected = axisQuestions.reduce((sum, q, i) => {
            const points = POINTS.get(picked[i]!)!;
            return sum + (q.keyed === FIRST[index] ? points : -points);
          }, 0);

          const result = scoreAnswers(answers);
          expect(result.scores[index]).toBe(expected);
          expect(result.type[index]).toBe(expected >= 1 ? FIRST[index] : SECOND[index]);
          checked += 1;
        }
      }
    }
    expect(checked).toBe(125);
  });
});

// ---- 전체 응답
describe("scoreAnswers", () => {
  it("sends ties to the second letter", () => {
    const result = scoreAnswers(neutralAnswers());
    expect(result.scores).toEqual([0, 0, 0, 0]);
    expect(result.type).toBe("INFP");
    expect(result.neutralCount).toBe(12);
  });

  it("gives ESTJ when every answer is 매우 그렇다", () => {
    // 축마다 앞 글자 키 2문항(+2, +2)과 뒤 글자 키 1문항(−2)
    const result = scoreAnswers(Array.from({ length: 12 }, () => 1 as AnswerValue));
    expect(result.type).toBe("ESTJ");
    expect(result.scores).toEqual([2, 2, 2, 2]);
    expect(result.neutralCount).toBe(0);
  });

  it("matches typeFromScores and reaches all 16 types over 10,000 seeded random answers", () => {
    const random = seededRandom(20261219);
    const seen = new Set<string>();
    for (let n = 0; n < 10_000; n += 1) {
      const answers = Array.from(
        { length: 12 },
        () => VALUES[Math.floor(random() * VALUES.length)]!,
      );
      const result = scoreAnswers(answers);
      expect(result.type).toBe(typeFromScores(result.scores));
      expect(result.neutralCount).toBe(answers.filter((v) => v === NEUTRAL).length);
      for (const score of result.scores) expect(Math.abs(score)).toBeLessThanOrEqual(6);
      seen.add(result.type);
    }
    expect([...seen].sort()).toEqual([...TYPE_CODES].sort());
  });

  it("rejects a wrong number of answers", () => {
    expect(() => scoreAnswers([1, 2, 3])).toThrow();
  });
});

// ---- 비율 표시 (F-06)
describe("dominantPercent", () => {
  it("maps |score| 0~6 to the seven PRD steps", () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(dominantPercent)).toEqual([50, 58, 67, 75, 83, 92, 100]);
    expect(dominantPercent(-4)).toBe(83);
  });
});
