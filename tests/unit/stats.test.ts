import { describe, expect, it } from "vitest";
import {
  axisShares,
  buildStatsPayload,
  countsFromRows,
  isStatsPublic,
  parseStatsPayload,
  sharePercent,
  typeRank,
  typeRows,
} from "@/lib/stats";
import { TYPE_CODES } from "@/lib/types";
import { seededRandom } from "./helpers";

const NOW = new Date("2026-12-19T05:05:00Z");

describe("buildStatsPayload", () => {
  it("fills missing types with 0 and ignores unknown names", () => {
    const stats = buildStatsPayload({ ENFP: 3, INTJ: 1, ABCD: 99, ISTJ: -2 }, NOW);
    expect(stats.total).toBe(4);
    expect(stats.byType.ENFP).toBe(3);
    expect(stats.byType.ISTJ).toBe(0);
    expect(stats.byAxis).toMatchObject({ E: 3, I: 1, N: 4, S: 0, F: 3, T: 1, P: 3, J: 1 });
    expect(stats.updatedAt).toBe("2026-12-19T05:05:00.000Z");
  });
});

describe("percentages and rank", () => {
  it("sums to 100% within rounding for random counts", () => {
    const random = seededRandom(7);
    for (let n = 0; n < 200; n += 1) {
      const counts = Object.fromEntries(TYPE_CODES.map((c) => [c, Math.floor(random() * 500)]));
      const stats = buildStatsPayload(counts, NOW);
      if (stats.total === 0) continue;
      const sum = typeRows(stats, "count").reduce((s, row) => s + row.percent, 0);
      expect(Math.abs(sum - 100)).toBeLessThanOrEqual(0.5);
    }
  });

  it("rounds to one decimal place", () => {
    expect(sharePercent(1, 3)).toBe(33.3);
    expect(sharePercent(0, 0)).toBe(0);
  });

  it("gives tied types the same rank", () => {
    const stats = buildStatsPayload({ ENFP: 10, INFP: 10, ISTJ: 5 }, NOW);
    expect(typeRank(stats, "ENFP")).toBe(1);
    expect(typeRank(stats, "INFP")).toBe(1);
    expect(typeRank(stats, "ISTJ")).toBe(3);
  });

  it("sorts rows by count, then by code", () => {
    const stats = buildStatsPayload({ ISTJ: 5, ENFP: 10, INFP: 10 }, NOW);
    expect(
      typeRows(stats, "count")
        .slice(0, 3)
        .map((r) => r.code),
    ).toEqual(["ENFP", "INFP", "ISTJ"]);
    expect(typeRows(stats, "code")[0]!.code).toBe("ENFJ");
  });

  it("splits each axis into two shares that add up to 100", () => {
    const stats = buildStatsPayload({ ENFP: 2, INTJ: 1 }, NOW);
    const [ei] = axisShares(stats);
    expect(ei).toEqual({
      axis: "EI",
      first: { letter: "E", percent: 67 },
      second: { letter: "I", percent: 33 },
    });
  });
});

describe("isStatsPublic", () => {
  it("opens at 30 participants", () => {
    expect(isStatsPublic(buildStatsPayload({ ENFP: 29 }, NOW))).toBe(false);
    expect(isStatsPublic(buildStatsPayload({ ENFP: 30 }, NOW))).toBe(true);
  });
});

describe("parseStatsPayload", () => {
  it("accepts the API shape", () => {
    const stats = parseStatsPayload({
      total: 3,
      byType: { ENFP: 3 },
      updatedAt: NOW.toISOString(),
    });
    expect(stats?.byType.ENFP).toBe(3);
  });

  it("rejects broken shapes", () => {
    expect(parseStatsPayload(null)).toBeNull();
    expect(parseStatsPayload({ total: "3", byType: {}, updatedAt: NOW.toISOString() })).toBeNull();
    expect(parseStatsPayload({ total: 3, byType: {}, updatedAt: "어제" })).toBeNull();
  });
});

describe("countsFromRows", () => {
  it("turns type_counts rows into counts, accepting bigint strings", () => {
    expect(
      countsFromRows([
        { type: "ENFP", n: 3 },
        { type: "INTJ", n: "12" },
      ]),
    ).toEqual({
      ENFP: 3,
      INTJ: 12,
    });
  });

  it("drops malformed rows and non-array input", () => {
    expect(countsFromRows([null, { n: 3 }, { type: 5, n: 1 }, { type: "ISTJ", n: "x" }])).toEqual({
      ISTJ: 0,
    });
    expect(countsFromRows({ type: "ENFP", n: 1 })).toEqual({});
    expect(countsFromRows(null)).toEqual({});
  });
});
