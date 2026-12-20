/** 유형 분포 통계 계산: 비율, 순위, 축별 분포, 공개 기준 (PRD F-13, F-14, 7.6). */
import { STATS_MIN_PARTICIPANTS } from "@/lib/constants";
import { FIRST_LETTER, SECOND_LETTER } from "@/lib/scoring";
import {
  AXES,
  LETTERS,
  TYPE_CODES,
  isTypeCode,
  type Axis,
  type Letter,
  type TypeCode,
} from "@/lib/types";

export type TypeCounts = Record<TypeCode, number>;

export type StatsPayload = {
  total: number;
  byType: TypeCounts;
  byAxis: Record<Letter, number>;
  /** 집계한 시각 (ISO 8601, UTC) */
  updatedAt: string;
};

export type TypeRow = { code: TypeCode; count: number; percent: number };

export type AxisShare = {
  axis: Axis;
  first: { letter: Letter; percent: number };
  second: { letter: Letter; percent: number };
};

function zeroCounts(): TypeCounts {
  return Object.fromEntries(TYPE_CODES.map((code) => [code, 0])) as TypeCounts;
}

/** DB에서 온 유형별 인원을 응답 형태로 만든다. 모르는 유형 이름과 음수는 버린다. */
export function buildStatsPayload(
  counts: Readonly<Record<string, number>>,
  now: Date,
): StatsPayload {
  const byType = zeroCounts();
  for (const [code, count] of Object.entries(counts)) {
    if (isTypeCode(code) && Number.isFinite(count) && count > 0) byType[code] = Math.floor(count);
  }
  const total = TYPE_CODES.reduce((sum, code) => sum + byType[code], 0);
  const byAxis = Object.fromEntries(LETTERS.map((l) => [l, 0])) as Record<Letter, number>;
  for (const code of TYPE_CODES) {
    for (const letter of code) {
      if ((LETTERS as readonly string[]).includes(letter)) byAxis[letter as Letter] += byType[code];
    }
  }
  return { total, byType, byAxis, updatedAt: now.toISOString() };
}

/** type_counts 함수(RPC)가 돌려준 행 [{ type, n }]을 유형별 인원으로 바꾼다. 형식이 틀린 행은 버린다. */
export function countsFromRows(rows: unknown): Record<string, number> {
  const counts: Record<string, number> = {};
  if (!Array.isArray(rows)) return counts;
  for (const row of rows) {
    const { type, n } = (row ?? {}) as { type?: unknown; n?: unknown };
    if (typeof type === "string") counts[type] = Number(n) || 0;
  }
  return counts;
}

export function isStatsPublic(stats: StatsPayload): boolean {
  return stats.total >= STATS_MIN_PARTICIPANTS;
}

/** 전체 대비 비율, 소수 첫째 자리 (F-13) */
export function sharePercent(count: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((count / total) * 1000) / 10;
}

/** 1 + 나보다 많은 유형 수. 같은 인원은 같은 순위다. */
export function typeRank(stats: StatsPayload, code: TypeCode): number {
  const mine = stats.byType[code];
  return 1 + TYPE_CODES.filter((other) => stats.byType[other] > mine).length;
}

export function typeRows(stats: StatsPayload, order: "count" | "code"): TypeRow[] {
  const rows = TYPE_CODES.map((code) => ({
    code,
    count: stats.byType[code],
    percent: sharePercent(stats.byType[code], stats.total),
  }));
  return rows.sort((a, b) =>
    order === "count" && a.count !== b.count ? b.count - a.count : a.code.localeCompare(b.code),
  );
}

/** 축마다 앞 글자·뒤 글자 비율. 정수로 반올림하고 둘의 합이 100이 되게 한다. */
export function axisShares(stats: StatsPayload): AxisShare[] {
  return AXES.map((axis) => {
    const first = FIRST_LETTER[axis];
    const second = SECOND_LETTER[axis];
    const firstPercent =
      stats.total > 0 ? Math.round((stats.byAxis[first] / stats.total) * 100) : 0;
    return {
      axis,
      first: { letter: first, percent: firstPercent },
      second: { letter: second, percent: stats.total > 0 ? 100 - firstPercent : 0 },
    };
  });
}

/** 클라이언트가 받은 JSON이 통계 응답 형태인지 확인한다. */
export function parseStatsPayload(data: unknown): StatsPayload | null {
  if (typeof data !== "object" || data === null) return null;
  const record = data as Record<string, unknown>;
  const { total, byType, updatedAt } = record;
  if (typeof total !== "number" || typeof updatedAt !== "string") return null;
  if (Number.isNaN(Date.parse(updatedAt))) return null;
  if (typeof byType !== "object" || byType === null) return null;
  const counts: Record<string, number> = {};
  for (const [code, count] of Object.entries(byType)) {
    if (typeof count === "number") counts[code] = count;
  }
  return buildStatsPayload(counts, new Date(updatedAt));
}
