import { describe, expect, it } from "vitest";
import { answersToString, parseResultInput } from "@/lib/validate";

const ANON = "3f2c8a5e-1b7d-4c9a-8e2f-6d5b4a3c2e1f";

describe("parseResultInput", () => {
  it("accepts a well-formed body", () => {
    const parsed = parseResultInput({ anonId: ANON, answers: "123451234512", version: 1 });
    expect(parsed).toEqual({
      ok: true,
      value: { anonId: ANON, answers: [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2], version: 1 },
    });
  });

  it("names the first broken field", () => {
    expect(parseResultInput("text")).toEqual({ ok: false, error: "invalid_body" });
    expect(parseResultInput({ anonId: "abc", answers: "111111111111", version: 1 })).toEqual({
      ok: false,
      error: "invalid_anon_id",
    });
    expect(parseResultInput({ anonId: ANON, answers: "11111111111", version: 1 })).toEqual({
      ok: false,
      error: "invalid_answers",
    });
    expect(parseResultInput({ anonId: ANON, answers: "111111111116", version: 1 })).toEqual({
      ok: false,
      error: "invalid_answers",
    });
    expect(parseResultInput({ anonId: ANON, answers: "111111111111", version: 1.5 })).toEqual({
      ok: false,
      error: "invalid_version",
    });
  });
});

describe("answersToString", () => {
  it("writes one digit per question", () => {
    expect(answersToString([1, 5, 3])).toBe("153");
  });
});
