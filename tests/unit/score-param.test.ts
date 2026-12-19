import { describe, expect, it } from "vitest";
import { formatScoreParam, parseScoreParam } from "@/lib/score-param";

describe("formatScoreParam", () => {
  it("joins the four axis scores with commas", () => {
    expect(formatScoreParam([4, -2, -5, -1])).toBe("4,-2,-5,-1");
  });
});

describe("parseScoreParam", () => {
  it("reads a value that agrees with the type", () => {
    expect(parseScoreParam("4,-2,-5,-1", "ENFP")).toEqual([4, -2, -5, -1]);
  });

  it("accepts 0 as the second letter (tie)", () => {
    expect(parseScoreParam("0,0,0,0", "INFP")).toEqual([0, 0, 0, 0]);
    expect(parseScoreParam("-0,0,0,0", "INFP")).toEqual([0, 0, 0, 0]);
  });

  it("returns null when a score points to another letter", () => {
    expect(parseScoreParam("-3,-2,-5,-1", "ENFP")).toBeNull();
    expect(parseScoreParam("0,-2,-5,-1", "ENFP")).toBeNull();
  });

  it("returns null for broken values", () => {
    expect(parseScoreParam(null, "ENFP")).toBeNull();
    expect(parseScoreParam("", "ENFP")).toBeNull();
    expect(parseScoreParam("4,-2,-5", "ENFP")).toBeNull();
    expect(parseScoreParam("4,-2,-5,-1,0", "ENFP")).toBeNull();
    expect(parseScoreParam("4,-2,x,-1", "ENFP")).toBeNull();
    expect(parseScoreParam("4.5,-2,-5,-1", "ENFP")).toBeNull();
    expect(parseScoreParam("9,9,9,9", "ESTJ")).toBeNull();
    expect(parseScoreParam("7,-2,-5,-1", "ENFP")).toBeNull();
  });
});
