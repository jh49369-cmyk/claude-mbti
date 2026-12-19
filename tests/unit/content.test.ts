/**
 * 콘텐츠 검사 (PRD F-07, 7.1). npm run check:content가 이 파일만 돌리고, 실패하면 빌드가 멈춘다.
 * 규칙을 바꾸면 PRD 7.1과 이 파일을 함께 고친다.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { QUESTION_COUNT } from "@/lib/constants";
import { QUESTIONS, SCALE } from "@/lib/content";
import { TYPE_PROFILES } from "@/lib/profiles";
import { PALETTE, groupOf } from "@/lib/groups";
import { FIRST_LETTER, MAX_AXIS_SCORE, SECOND_LETTER } from "@/lib/scoring";
import { AXES, TYPE_CODES } from "@/lib/types";

function expectAll(values: string[], count: number, maxLength: number, label: string) {
  expect(values, `${label} 개수`).toHaveLength(count);
  for (const value of values) {
    expect(value.trim(), `${label} 빈 값`).not.toBe("");
    expect(value.length, `${label} "${value}" 길이`).toBeLessThanOrEqual(maxLength);
  }
}

describe("questions.json", () => {
  it("has 12 questions with unique ids and orders 1~12", () => {
    expect(QUESTIONS).toHaveLength(QUESTION_COUNT);
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTION_COUNT);
    expect(QUESTIONS.map((q) => q.order)).toEqual(
      Array.from({ length: QUESTION_COUNT }, (_, i) => i + 1),
    );
  });

  it("cycles EI → SN → TF → JP (F-02)", () => {
    QUESTIONS.forEach((q, i) => expect(q.axis).toBe(AXES[i % AXES.length]));
  });

  it("keys two first letters and one second letter per axis", () => {
    for (const axis of AXES) {
      const keys = QUESTIONS.filter((q) => q.axis === axis).map((q) => q.keyed);
      expect(keys.filter((k) => k === FIRST_LETTER[axis])).toHaveLength(2);
      expect(keys.filter((k) => k === SECOND_LETTER[axis])).toHaveLength(1);
    }
  });

  it("keeps statements within 40 characters", () => {
    expectAll(
      QUESTIONS.map((q) => q.statement),
      QUESTION_COUNT,
      40,
      "진술문",
    );
  });
});

describe("scale.json", () => {
  it("has values 1~5 scored +2~−2 with one neutral option", () => {
    expect(SCALE.map((o) => o.value)).toEqual([1, 2, 3, 4, 5]);
    expect(SCALE.map((o) => o.points)).toEqual([2, 1, 0, -1, -2]);
    expect(SCALE.filter((o) => o.points === 0)).toHaveLength(1);
    for (const o of SCALE) expect(o.label.trim()).not.toBe("");
  });

  it("agrees with MAX_AXIS_SCORE (3 questions × 2 points)", () => {
    const maxPoints = Math.max(...SCALE.map((o) => o.points));
    expect((QUESTION_COUNT / AXES.length) * maxPoints).toBe(MAX_AXIS_SCORE);
  });
});

describe("types.json", () => {
  it("has all 16 types exactly once", () => {
    expect(TYPE_PROFILES.map((t) => t.code).sort()).toEqual([...TYPE_CODES].sort());
  });

  describe.each(TYPE_PROFILES.map((t) => [t.code, t] as const))("%s", (code, profile) => {
    it("follows the PRD 7.1 length and count rules", () => {
      expect(profile.group).toBe(groupOf(code));
      expectAll([profile.alias], 1, 10, "별칭");
      expectAll([profile.summary], 1, 40, "한 줄 요약");
      expectAll(profile.keywords, 3, 8, "키워드");
      expectAll(profile.traits, 4, 40, "특징");
      expectAll(profile.strengths, 3, 35, "강점");
      expectAll(profile.weaknesses, 3, 35, "조심하면 좋은 점");
      expectAll(profile.careers, 5, 12, "추천 직업");
    });
  });
});

describe("PALETTE", () => {
  it("matches the @theme colors in app/globals.css", () => {
    const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
    for (const [name, hex] of Object.entries(PALETTE)) {
      expect(css.toLowerCase(), `--color-${name}`).toContain(
        `--color-${name}: ${hex.toLowerCase()};`,
      );
    }
  });
});
