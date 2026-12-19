/** 결과 기록 API의 입력 검사 (PRD F-12, 7.6). 외부 검증 라이브러리 없이 쓴다. */
import { QUESTION_COUNT } from "@/lib/constants";
import type { AnswerValue } from "@/lib/types";

export type ResultInput = {
  anonId: string;
  answers: AnswerValue[];
  version: number;
};

export type ValidationError =
  "invalid_body" | "invalid_anon_id" | "invalid_answers" | "invalid_version";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ANSWERS = new RegExp(`^[1-5]{${QUESTION_COUNT}}$`);

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function answersToString(answers: readonly AnswerValue[]): string {
  return answers.join("");
}

export function parseResultInput(
  body: unknown,
): { ok: true; value: ResultInput } | { ok: false; error: ValidationError } {
  if (typeof body !== "object" || body === null) return { ok: false, error: "invalid_body" };
  const { anonId, answers, version } = body as Record<string, unknown>;
  if (!isUuid(anonId)) return { ok: false, error: "invalid_anon_id" };
  if (typeof answers !== "string" || !ANSWERS.test(answers)) {
    return { ok: false, error: "invalid_answers" };
  }
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    return { ok: false, error: "invalid_version" };
  }
  return {
    ok: true,
    value: {
      anonId: anonId.toLowerCase(),
      answers: [...answers].map((ch) => Number(ch) as AnswerValue),
      version,
    },
  };
}
